// Histórico de listas de presença (físicas e digitais encerradas).
// Listas físicas PENDENTES (aba Presença física) não pedem PIN: listar, abrir, foto, conferência, concluir, excluir.
// Listas CONCLUÍDAS, digitais encerradas e 'registros' (aba Histórico) exigem o PIN do departamento ou o mestre.
// 'registrar' (ao gerar o PDF) também é sem PIN. 'listar' aceita dep='*' (todos os departamentos).
// POST /api/historico {pin, dep, acao, ...}
//   registrar {dep, id?, meta, participantes} -> grava/atualiza uma lista FÍSICA como 'pendente' (devolve {id}); sem PIN
//   listar                                -> listas físicas do departamento + listas digitais encerradas
//   abrir {id}                            -> detalhes (participantes e foto, se houver)
//   foto {id, img}                        -> anexa a foto da lista assinada (JPEG, até ~700 KB)
//   concluir {id, valor}                  -> marca como concluída (exige foto) ou volta para pendente
//   presenca {id, marcas:{pid:'P'|'A'|''}, extras:[nome ou {n:nome,l:linha}]} -> grava a conferência (presente/ausente) e pessoas não pré-cadastradas
//   registros                             -> uma linha por pessoa x treinamento (listas concluídas) para filtro e Excel
//   excluir {id}                          -> apaga a lista física do histórico
// Chaves: hist:ID (meta), hist:ID:pt (participantes), hist:ID:ft (foto), zset "historico".
const L = require('./_lib');

const MAX_FOTO = 700000;
const fotoOk = s => typeof s === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= MAX_FOTO;
const depDe = m => (m && m.dep) || 'xi';

function partes(lista) {
  const vistos = new Set(), saida = [];
  (lista || []).slice(0, L.MAX_PART).forEach((raw, i) => {
    const p = L.pessoa(raw);
    if (!p.n || !L.nomeOk(p.n)) return;
    const pid = 'p' + i.toString(36) + Math.floor(Math.random() * 46656).toString(36);
    if (vistos.has(pid)) return;
    vistos.add(pid);
    saida.push([pid, JSON.stringify({ ...p, o: i + 1 })]);
  });
  return saida;
}


// Registro da lista impressa: público (sem PIN). Limites: departamento existente, 120 registros por hora por IP,
// e só atualiza uma lista que ainda está pendente no mesmo departamento.
async function registrar(req, res, b) {
  const dep = String(b.dep || ''), id = String(b.id || '');
  const deps = await L.getDeps();
  if (!deps.some(d => d.id === dep)) return L.enviar(res, 400, { erro: 'Departamento inválido' });
  const chave = 'reg:' + L.ip(req);
  const [n] = await L.pipe([['INCR', chave], ['EXPIRE', chave, 3600]]);
  if (n > 120) return L.enviar(res, 429, { erro: 'Muitas listas geradas em pouco tempo. Tente de novo mais tarde.' });

  const meta = L.metaLimpa(b.meta), ps = partes(b.participantes);
  if (!ps.length) return L.enviar(res, 400, { erro: 'Informe ao menos um participante com nome e sobrenome.' });
  let hid = L.ID_OK.test(id) ? id : '', atual = null;
  if (hid) {
    atual = L.parse(await L.redis(['GET', `hist:${hid}`]));
    if (atual && depDe(atual) !== dep) return L.enviar(res, 403, { erro: 'Esta lista pertence a outro departamento.' });
    if (atual && atual.status === 'concluida') hid = ''; // lista já concluída não é alterada: vira um novo registro
  }
  const agora = Date.now();
  if (hid && atual) {
    await L.pipe([['SET', `hist:${hid}`, JSON.stringify({ ...atual, ...meta, gerador: atual.gerador || meta.gerador, qtd: ps.length, atualizada: agora })], ['DEL', `hist:${hid}:pt`], ['HSET', `hist:${hid}:pt`, ...ps.flat()]]);
    return L.enviar(res, 200, { ok: true, id: hid, atualizada: true });
  }
  hid = L.novoId();
  await L.pipe([['SET', `hist:${hid}`, JSON.stringify({ ...meta, tipo: 'fisica', status: 'pendente', dep, criada: agora, qtd: ps.length })], ['HSET', `hist:${hid}:pt`, ...ps.flat()], ['ZADD', 'historico', agora, hid]]);
  return L.enviar(res, 200, { ok: true, id: hid });
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return L.enviar(res, 405, { erro: 'Método não permitido' }); }
    const b = L.corpo(req);
    if (b.acao === 'registrar') return registrar(req, res, b);
    if (b.acao === 'registros' && !b.pin) return L.enviar(res, 401, { erro: 'O Histórico exige o PIN do departamento.' });
    const auth = await L.acesso(req, res, b, { todos: b.acao === 'listar' });
    if (!auth) return;
    if (!auth.dep) return L.enviar(res, 400, { erro: 'Departamento inválido' });
    const dep = auth.dep, id = String(b.id || '');
    const precisaId = ['abrir', 'foto', 'presenca', 'concluir', 'excluir'].includes(b.acao);
    let m0 = null;
    if (precisaId) {
      if (!L.ID_OK.test(id)) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
      m0 = L.parse(await L.redis(['GET', `hist:${id}`]));
      if (!m0) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
      if (depDe(m0) !== dep) return L.enviar(res, 403, { erro: 'Esta lista pertence a outro departamento.' });
      if (auth.anon && m0.status === 'concluida') return L.enviar(res, 401, { erro: 'Lista concluída: ela está no Histórico, que exige o PIN do departamento.' });
    }

    switch (b.acao) {
      case 'listar': {
        const out = [];
        const fis = (await L.redis(['ZREVRANGE', 'historico', 0, 499])) || [];
        if (fis.length) {
          const r = await L.pipe(fis.flatMap(i => [['GET', `hist:${i}`], ['EXISTS', `hist:${i}:ft`]]));
          fis.forEach((i, k) => { const m = L.parse(r[k * 2]); if (m && (dep === '*' || depDe(m) === dep) && !(auth.anon && m.status === 'concluida')) out.push({ id: i, tipo: 'fisica', meta: m, total: m.qtd || 0, assinaram: null, foto: !!r[k * 2 + 1] }); });
        }
        const dig = auth.anon ? [] : ((await L.redis(['ZREVRANGE', 'sessoes', 0, 299])) || []);
        if (dig.length) {
          const metas = await L.pipe(dig.map(i => ['GET', `sess:${i}`]));
          const ids = [], ms = [];
          dig.forEach((i, k) => { const m = L.parse(metas[k]); if (m && m.encerrada && depDe(m) === dep) { ids.push(i); ms.push(m); } });
          if (ids.length) {
            const r = await L.pipe(ids.flatMap(i => [['HLEN', `sess:${i}:pt`], ['HLEN', `sess:${i}:sg`]]));
            ids.forEach((i, k) => out.push({ id: i, tipo: 'digital', meta: { ...ms[k], status: 'concluida' }, total: r[k * 2], assinaram: r[k * 2 + 1], foto: false }));
          }
        }
        out.sort((a, c) => (c.meta.criada || 0) - (a.meta.criada || 0));
        return L.enviar(res, 200, { ok: true, listas: out.slice(0, 300) });
      }

      case 'abrir': {
        const [pt, ft] = await L.pipe([['HGETALL', `hist:${id}:pt`], ['GET', `hist:${id}:ft`]]);
        const participantes = Object.entries(L.pares(pt)).map(([pid, v]) => ({ id: pid, ...L.parse(v) })).sort((a, c) => (a.o || 0) - (c.o || 0))
          .map(p => ({ pid: p.id, nome: String(p.n || '').toUpperCase(), re: String(p.re || '').toUpperCase(), cc: String(p.cc || '').toUpperCase(), cargo: String(p.cargo || '').toUpperCase(), pr: p.pr || '', extra: !!p.x, linha: p.l || 0 }));
        return L.enviar(res, 200, { ok: true, id, meta: m0, participantes, foto: ft || null });
      }

      case 'foto': {
        if (!fotoOk(b.img)) return L.enviar(res, 400, { erro: 'Foto inválida ou muito grande.' });
        const m = { ...m0, status: 'pendente', fotoEm: Date.now() };
        delete m.concluida;
        await L.pipe([['SET', `hist:${id}:ft`, b.img], ['SET', `hist:${id}`, JSON.stringify(m)]]);
        return L.enviar(res, 200, { ok: true });
      }

      case 'presenca': {
        if (m0.status === 'concluida') return L.enviar(res, 400, { erro: 'Lista concluída: volte para pendente para alterar a conferência.' });
        const pt = L.pares(await L.redis(['HGETALL', `hist:${id}:pt`]));
        const marcas = b.marcas && typeof b.marcas === 'object' ? b.marcas : {};
        const cmds = []; let maior = 0;
        for (const [pid, v] of Object.entries(pt)) {
          const p = L.parse(v) || {}; maior = Math.max(maior, p.o || 0);
          const mk = marcas[pid];
          if (mk === 'P' || mk === 'A') p.pr = mk; else if (mk === '') delete p.pr; else continue;
          cmds.push(['HSET', `hist:${id}:pt`, pid, JSON.stringify(p)]);
        }
        const extras = (Array.isArray(b.extras) ? b.extras : []).slice(0, 30);
        let add = 0;
        for (const e of extras) {
          const nome = L.nomeNorm(String((e && e.n) || e || '')).toUpperCase();
          if (!L.nomeOk(nome)) continue;
          const pid = 'x' + Date.now().toString(36) + add.toString(36) + Math.floor(Math.random() * 1296).toString(36);
          const lin = Math.floor(Number(e && e.l)); // linha do papel onde o nome manuscrito aparece (opcional)
          cmds.push(['HSET', `hist:${id}:pt`, pid, JSON.stringify({ n: nome, re: '', cc: '', cargo: '', o: maior + 1 + add, x: 1, pr: 'P', ...(lin >= 1 && lin <= 60 ? { l: lin } : {}) })]);
          add++;
        }
        if (cmds.length) await L.pipe(cmds);
        return L.enviar(res, 200, { ok: true, adicionados: add });
      }

      case 'registros': {
        const linhas = [];
        const sit = (m, nome, re, cc, cargo, pr, extra, tipo, lid) => linhas.push({ lid, tipo, treinamento: m.treinamento || '', data: m.data || '', turma: m.turma || '', horario: m.horario || '', local: m.local || '', instrutor: m.instrutor || '', nome, re, cc, cargo, situacao: pr === 'P' ? 'PRESENTE' : 'AUSENTE', extra: !!extra });
        const fis = (await L.redis(['ZREVRANGE', 'historico', 0, 299])) || [];
        if (fis.length) {
          const ms = await L.pipe(fis.map(i => ['GET', `hist:${i}`]));
          const ok = fis.filter((i, k) => { const m = L.parse(ms[k]); return m && depDe(m) === dep && m.status === 'concluida'; });
          const metas = fis.map((i, k) => L.parse(ms[k]));
          const pts = ok.length ? await L.pipe(ok.map(i => ['HGETALL', `hist:${i}:pt`])) : [];
          ok.forEach((i, k) => {
            const m = metas[fis.indexOf(i)];
            Object.values(L.pares(pts[k])).map(v => L.parse(v) || {}).sort((a, c) => (a.o || 0) - (c.o || 0))
              .forEach(p => sit(m, String(p.n || '').toUpperCase(), String(p.re || '').toUpperCase(), String(p.cc || '').toUpperCase(), String(p.cargo || '').toUpperCase(), p.pr === 'P' ? 'P' : 'A', p.x, 'fisica', i));
          });
        }
        const dig = (await L.redis(['ZREVRANGE', 'sessoes', 0, 199])) || [];
        if (dig.length) {
          const ms = await L.pipe(dig.map(i => ['GET', `sess:${i}`]));
          const ok = dig.filter((i, k) => { const m = L.parse(ms[k]); return m && m.encerrada && depDe(m) === dep; });
          const metas = dig.map((i, k) => L.parse(ms[k]));
          const r = ok.length ? await L.pipe(ok.flatMap(i => [['HGETALL', `sess:${i}:pt`], ['HKEYS', `sess:${i}:sg`]])) : [];
          ok.forEach((i, k) => {
            const m = metas[dig.indexOf(i)], assin = new Set(r[k * 2 + 1] || []);
            Object.entries(L.pares(r[k * 2])).map(([pid, v]) => [pid, L.parse(v) || {}]).sort((a, c) => (a[1].o || 0) - (c[1].o || 0))
              .forEach(([pid, p]) => sit(m, String(p.n || '').toUpperCase(), String(p.re || '').toUpperCase(), String(p.cc || '').toUpperCase(), String(p.cargo || '').toUpperCase(), assin.has(pid) ? 'P' : 'A', false, 'digital', i));
          });
        }
        linhas.sort((a, c) => String(c.data).localeCompare(String(a.data)) || a.nome.localeCompare(c.nome));
        return L.enviar(res, 200, { ok: true, linhas: linhas.slice(0, 5000) });
      }

      case 'concluir': {
        if (b.valor) {
          if (!(await L.redis(['EXISTS', `hist:${id}:ft`]))) return L.enviar(res, 400, { erro: 'Anexe a foto da lista assinada antes de concluir.' });
          const pend = Object.values(L.pares(await L.redis(['HGETALL', `hist:${id}:pt`]))).filter(v => { const p = L.parse(v) || {}; return p.pr !== 'P' && p.pr !== 'A'; }).length;
          if (pend) return L.enviar(res, 400, { erro: `Marque presente ou ausente em todas as linhas (faltam ${pend}).` });
          await L.redis(['SET', `hist:${id}`, JSON.stringify({ ...m0, status: 'concluida', concluida: Date.now() })]);
        } else {
          const m = { ...m0, status: 'pendente' }; delete m.concluida;
          await L.redis(['SET', `hist:${id}`, JSON.stringify(m)]);
        }
        return L.enviar(res, 200, { ok: true });
      }

      case 'excluir':
        if (m0.status === 'concluida' && !auth.mestre) return L.enviar(res, 403, { erro: 'Lista concluída faz parte do histórico: só o PIN mestre pode excluir.' });
        await L.pipe([['DEL', `hist:${id}`, `hist:${id}:pt`, `hist:${id}:ft`], ['ZREM', 'historico', id]]);
        return L.enviar(res, 200, { ok: true });

      default:
        return L.enviar(res, 400, { erro: 'Ação inválida' });
    }
  } catch (err) {
    return L.enviar(res, 500, { erro: 'Falha ao acessar o armazenamento' });
  }
};
