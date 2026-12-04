// Histórico de listas de presença (físicas e digitais encerradas). Exige o PIN do departamento ou o PIN mestre.
// POST /api/historico {pin, dep, acao, ...}
//   registrar {id?, meta, participantes}  -> grava/atualiza uma lista FÍSICA como 'pendente' (devolve {id})
//   listar                                -> listas físicas do departamento + listas digitais encerradas
//   abrir {id}                            -> detalhes (participantes e foto, se houver)
//   foto {id, img}                        -> anexa a foto da lista assinada (JPEG, até ~700 KB)
//   concluir {id, valor}                  -> marca como concluída (exige foto) ou volta para pendente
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

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return L.enviar(res, 405, { erro: 'Método não permitido' }); }
    const b = L.corpo(req);
    const auth = await L.autenticar(req, res, b.pin, String(b.dep || ''));
    if (!auth) return;
    if (!auth.dep) return L.enviar(res, 400, { erro: 'Departamento inválido' });
    const dep = auth.dep, id = String(b.id || '');
    const precisaId = ['abrir', 'foto', 'concluir', 'excluir'].includes(b.acao);
    let m0 = null;
    if (precisaId) {
      if (!L.ID_OK.test(id)) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
      m0 = L.parse(await L.redis(['GET', `hist:${id}`]));
      if (!m0) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
      if (depDe(m0) !== dep) return L.enviar(res, 403, { erro: 'Esta lista pertence a outro departamento.' });
    }

    switch (b.acao) {
      case 'registrar': {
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
          await L.pipe([['SET', `hist:${hid}`, JSON.stringify({ ...atual, ...meta, qtd: ps.length, atualizada: agora })], ['DEL', `hist:${hid}:pt`], ['HSET', `hist:${hid}:pt`, ...ps.flat()]]);
          return L.enviar(res, 200, { ok: true, id: hid, atualizada: true });
        }
        hid = L.novoId();
        await L.pipe([['SET', `hist:${hid}`, JSON.stringify({ ...meta, tipo: 'fisica', status: 'pendente', dep, criada: agora, qtd: ps.length })], ['HSET', `hist:${hid}:pt`, ...ps.flat()], ['ZADD', 'historico', agora, hid]]);
        return L.enviar(res, 200, { ok: true, id: hid });
      }

      case 'listar': {
        const out = [];
        const fis = (await L.redis(['ZREVRANGE', 'historico', 0, 499])) || [];
        if (fis.length) {
          const r = await L.pipe(fis.flatMap(i => [['GET', `hist:${i}`], ['EXISTS', `hist:${i}:ft`]]));
          fis.forEach((i, k) => { const m = L.parse(r[k * 2]); if (m && depDe(m) === dep) out.push({ id: i, tipo: 'fisica', meta: m, total: m.qtd || 0, assinaram: null, foto: !!r[k * 2 + 1] }); });
        }
        const dig = (await L.redis(['ZREVRANGE', 'sessoes', 0, 299])) || [];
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
          .map(p => ({ nome: String(p.n || '').toUpperCase(), re: String(p.re || '').toUpperCase(), cc: String(p.cc || '').toUpperCase(), cargo: String(p.cargo || '').toUpperCase() }));
        return L.enviar(res, 200, { ok: true, id, meta: m0, participantes, foto: ft || null });
      }

      case 'foto': {
        if (!fotoOk(b.img)) return L.enviar(res, 400, { erro: 'Foto inválida ou muito grande.' });
        const m = { ...m0, status: 'pendente', fotoEm: Date.now() };
        delete m.concluida;
        await L.pipe([['SET', `hist:${id}:ft`, b.img], ['SET', `hist:${id}`, JSON.stringify(m)]]);
        return L.enviar(res, 200, { ok: true });
      }

      case 'concluir': {
        if (b.valor) {
          if (!(await L.redis(['EXISTS', `hist:${id}:ft`]))) return L.enviar(res, 400, { erro: 'Anexe a foto da lista assinada antes de concluir.' });
          await L.redis(['SET', `hist:${id}`, JSON.stringify({ ...m0, status: 'concluida', concluida: Date.now() })]);
        } else {
          const m = { ...m0, status: 'pendente' }; delete m.concluida;
          await L.redis(['SET', `hist:${id}`, JSON.stringify(m)]);
        }
        return L.enviar(res, 200, { ok: true });
      }

      case 'excluir':
        await L.pipe([['DEL', `hist:${id}`, `hist:${id}:pt`, `hist:${id}:ft`], ['ZREM', 'historico', id]]);
        return L.enviar(res, 200, { ok: true });

      default:
        return L.enviar(res, 400, { erro: 'Ação inválida' });
    }
  } catch (err) {
    return L.enviar(res, 500, { erro: 'Falha ao acessar o armazenamento' });
  }
};
