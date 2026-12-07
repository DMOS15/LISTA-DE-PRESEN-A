// Integração (onboarding) e avaliações de Segurança e Meio Ambiente.
// POST /api/prova {acao, ...}
//  Públicas (quem faz a prova, pelo QR code): 'inicio', 'enviar'.
//  Com PIN (aba Integração: PIN do departamento ou mestre): 'entrar', 'abrir', 'nomes', 'encerrar', 'resultados', 'placar'.
// Redis: integ:ativa = id da turma aberta; integ:t:<id> = turma; integ:r:<id> = hash "<prova>|<nome>" -> resultado;
//        integ:ts = ids recentes. Sem turma aberta, o resultado vai para o grupo do dia (id "d" + AAAAMMDD).
const L = require('./_lib');
const { PROVAS } = require('./_provas');

const VIDA = 400 * 86400;            // guarda por ~13 meses
const T_ID = /^([a-z2-7]{16}|d\d{8})$/;
const MAX_NOMES = 300;
const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);   // Brasília (UTC-3)
const diaId = () => 'd' + hojeBR().replace(/-/g, '');
const nomesLimpos = a => [...new Set((Array.isArray(a) ? a : []).map(L.nomeNorm).filter(L.nomeOk))].slice(0, MAX_NOMES).sort((x, y) => x.localeCompare(y, 'pt-BR'));
const turmaPub = t => t && ({ id: t.id, titulo: t.titulo, data: t.data, nomes: t.nomes || [] });

async function getTurma(id) {
  if (!T_ID.test(id || '')) return null;
  if (id[0] === 'd') return { id, titulo: 'Avaliações sem turma · ' + id.slice(7, 9) + '/' + id.slice(5, 7) + '/' + id.slice(1, 5), data: id.slice(1, 5) + '-' + id.slice(5, 7) + '-' + id.slice(7, 9), nomes: [], avulsa: true };
  return L.parse(await L.redis(['GET', 'integ:t:' + id]));
}
async function resultados(id) {
  return Object.values(L.pares(await L.redis(['HGETALL', 'integ:r:' + id]))).map(L.parse).filter(Boolean);
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return L.enviar(res, 405, { erro: 'Método não permitido' }); }
    const b = L.corpo(req), acao = String(b.acao || '');

    // ---------- público ----------
    if (acao === 'inicio') {
      const id = await L.redis(['GET', 'integ:ativa']);
      const t = id ? await getTurma(id) : null;
      const ps = {};
      Object.entries(PROVAS).forEach(([k, p]) => { ps[k] = { titulo: p.titulo, minimo: p.minimo, perguntas: p.perguntas.map(x => ({ q: x.q, o: x.o })) }; });
      return L.enviar(res, 200, { ok: true, turma: t ? turmaPub(t) : null, provas: ps });
    }
    if (acao === 'enviar') {
      const p = PROVAS[b.prova];
      if (!p) return L.enviar(res, 400, { erro: 'Avaliação inválida.' });
      const nome = L.nomeNorm(b.nome);
      if (!L.nomeOk(nome)) return L.enviar(res, 400, { erro: 'Informe nome e sobrenome.' });
      const resp = Array.isArray(b.respostas) ? b.respostas : [];
      if (resp.length !== p.perguntas.length || resp.some((r, i) => !Number.isInteger(r) || r < 0 || r >= p.perguntas[i].o.length)) return L.enviar(res, 400, { erro: 'Responda todas as perguntas.' });
      // limite simples por IP: 40 envios por hora
      const lim = 'integ:lim:' + L.ip(req);
      const [n] = await L.pipe([['INCR', lim], ['EXPIRE', lim, 3600]]);
      if (n > 40) return L.enviar(res, 429, { erro: 'Muitos envios deste aparelho. Aguarde um pouco.' });
      // turma: a aberta agora (se o id enviado for ela) ou o grupo do dia
      const ativa = await L.redis(['GET', 'integ:ativa']);
      const tid = ativa && String(b.turma || '') === ativa ? ativa : diaId();
      const t = await getTurma(tid);
      const acertos = resp.reduce((a, r, i) => a + (r === p.perguntas[i].c ? 1 : 0), 0);
      const total = p.perguntas.length, nota = Math.round(acertos * 100 / total), aprovado = nota >= p.minimo;
      const campo = b.prova + '|' + nome;
      const ant = L.parse(await L.redis(['HGET', 'integ:r:' + tid, campo]));
      const r = {
        nome, prova: b.prova, acertos, total, nota, aprovado,
        melhor: Math.max(nota, (ant && ant.melhor) || 0), tentativas: ((ant && ant.tentativas) || 0) + 1,
        naLista: !!(t && (t.nomes || []).includes(nome)), quando: Date.now(), respostas: resp
      };
      r.aprovadoAlguma = r.melhor >= p.minimo;
      const cmds = [['HSET', 'integ:r:' + tid, campo, JSON.stringify(r)], ['EXPIRE', 'integ:r:' + tid, VIDA]];
      if (tid[0] === 'd') cmds.push(['LREM', 'integ:ts', 0, tid], ['LPUSH', 'integ:ts', tid], ['LTRIM', 'integ:ts', 0, 199]);
      await L.pipe(cmds);
      return L.enviar(res, 200, {
        ok: true, acertos, total, nota, aprovado, minimo: p.minimo, tentativas: r.tentativas,
        correcao: p.perguntas.map((x, i) => ({ q: x.q, sua: x.o[resp[i]], certa: x.o[x.c], ok: resp[i] === x.c }))
      });
    }

    // ---------- com PIN ----------
    const auth = await L.autenticar(req, res, b.pin, String(b.dep || ''));
    if (!auth) return;
    const dep = auth.dep || '';
    const listar = async () => {
      const ids = (await L.redis(['LRANGE', 'integ:ts', 0, 59])) || [];
      const ts = (await Promise.all(ids.map(getTurma))).filter(Boolean);
      const ativa = await L.redis(['GET', 'integ:ativa']);
      return { ativa: ativa || null, turmas: ts.map(t => ({ id: t.id, titulo: t.titulo, data: t.data, n: (t.nomes || []).length, avulsa: !!t.avulsa, aberta: t.id === ativa })) };
    };
    if (acao === 'entrar') return L.enviar(res, 200, { ok: true, mestre: auth.mestre, ...(await listar()) });
    if (acao === 'abrir') {
      const id = L.novoId();
      const t = { id, titulo: L.txt(b.titulo, 80).toUpperCase() || 'INTEGRAÇÃO ' + hojeBR().split('-').reverse().join('/'), data: L.txt(b.data, 10) || hojeBR(), nomes: nomesLimpos(b.nomes), dep, criado: Date.now() };
      await L.pipe([['SET', 'integ:t:' + id, JSON.stringify(t), 'EX', VIDA], ['SET', 'integ:ativa', id, 'EX', 2 * 86400], ['LPUSH', 'integ:ts', id], ['LTRIM', 'integ:ts', 0, 199]]);
      return L.enviar(res, 200, { ok: true, turma: turmaPub(t), ...(await listar()) });
    }
    if (acao === 'nomes') {
      const t = await getTurma(String(b.id || ''));
      if (!t || t.avulsa) return L.enviar(res, 404, { erro: 'Turma não encontrada.' });
      t.nomes = nomesLimpos(b.nomes);
      if (b.titulo) t.titulo = L.txt(b.titulo, 80).toUpperCase();
      await L.redis(['SET', 'integ:t:' + t.id, JSON.stringify(t), 'EX', VIDA]);
      return L.enviar(res, 200, { ok: true, turma: turmaPub(t) });
    }
    if (acao === 'reabrir') {
      const t = await getTurma(String(b.id || ''));
      if (!t || t.avulsa) return L.enviar(res, 404, { erro: 'Turma não encontrada.' });
      await L.redis(['SET', 'integ:ativa', t.id, 'EX', 2 * 86400]);
      return L.enviar(res, 200, { ok: true, turma: turmaPub(t), ...(await listar()) });
    }
    if (acao === 'encerrar') { await L.redis(['DEL', 'integ:ativa']); return L.enviar(res, 200, { ok: true, ...(await listar()) }); }
    if (acao === 'resultados' || acao === 'placar') {
      const t = await getTurma(String(b.id || ''));
      if (!t) return L.enviar(res, 404, { erro: 'Turma não encontrada.' });
      const rs = await resultados(t.id);
      if (acao === 'placar') {
        const pr = String(b.prova || '');
        const feitos = new Set(rs.filter(x => !pr || x.prova === pr).map(x => x.nome));
        return L.enviar(res, 200, { ok: true, enviados: feitos.size, total: (t.nomes || []).length });
      }
      return L.enviar(res, 200, { ok: true, turma: turmaPub(t), resultados: rs.map(x => ({ ...x, respostas: undefined })) });
    }
    return L.enviar(res, 400, { erro: 'Ação inválida' });
  } catch (e) {
    return L.enviar(res, 500, { erro: e.message === 'sem-armazenamento' ? 'Armazenamento não configurado.' : 'Erro no servidor.' });
  }
};
