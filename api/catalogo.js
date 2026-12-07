// Cadastro de treinamentos compartilhado (Vercel Function + Upstash Redis).
// GET  /api/catalogo                      -> { ok:true, itens:[...]|null }  (leitura pública: o site precisa para gerar as listas)
// POST /api/catalogo {itens, pin?, dep?}  -> grava. Sem PIN qualquer um edita (sem apagar mais de 3 itens de uma vez);
//                                          PIN mestre grava tudo; PIN de departamento só os itens dele.
// POST /api/catalogo {pin, acao:'restaurar'} -> desfaz a última publicação (guarda 10 versões). Só PIN mestre.
const L = require('./_lib');
const KEY = 'catalogo-treinamentos';
const HIST = 'catalogo-treinamentos-historico';

function validar(itens) {
  if (!Array.isArray(itens) || itens.length > 500) return null;
  const out = [];
  for (const x of itens) {
    const nome = L.txt(x && x.nome, 120);
    const carga = Number(x && x.carga);
    const id = Number.isInteger(x && x.id) ? x.id : out.length + 1;
    if (!nome || !isFinite(carga) || carga <= 0 || carga > 24) return null;
    const dep = /^[a-z0-9-]{1,20}$/.test(String((x && x.dep) || '')) ? x.dep : 'xi';
    const val = Math.round(Number(x && x.validade));
    out.push({ id, nome, carga, dep, conteudo: L.txt(x && x.conteudo, 600), tabColab: L.txt(x && x.tabColab, 60), tabTerc: L.txt(x && x.tabTerc, 60), nomeExcel: L.txt(x && x.nomeExcel, 120), validade: val > 0 && val <= 3650 ? val : 0 });
  }
  return out;
}

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      const itens = L.parse(await L.redis(['GET', KEY]));
      return L.enviar(res, 200, { ok: true, itens: Array.isArray(itens) ? itens : null, protegido: true });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return L.enviar(res, 405, { erro: 'Método não permitido' }); }
    const b = L.corpo(req);
    const auth = await L.acesso(req, res, b, { semDep: true });
    if (!auth) return;
    if (b.acao === 'restaurar') {
      if (!auth.mestre) return L.enviar(res, 403, { erro: 'Só o PIN mestre desfaz publicações.' });
      const anterior = await L.redis(['LPOP', HIST]);
      if (!anterior) return L.enviar(res, 404, { erro: 'Não há versão anterior' });
      await L.redis(['SET', KEY, anterior]);
      return L.enviar(res, 200, { ok: true, itens: L.parse(anterior) });
    }
    if (!auth.mestre && !auth.anon && !auth.dep) return L.enviar(res, 400, { erro: 'Departamento inválido' });
    const novos = validar(b.itens);
    if (!novos) return L.enviar(res, 400, { erro: 'Dados inválidos' });
    const atual = await L.redis(['GET', KEY]);
    const bloq = L.protegerExclusao(L.parse(atual) || [], novos, auth);
    if (bloq) return L.enviar(res, 403, { erro: bloq });
    const itens = auth.anon ? novos : L.mesclarDep(L.parse(atual) || [], novos, auth);
    if (!itens.length) return L.enviar(res, 400, { erro: 'O cadastro não pode ficar vazio.' });
    const novo = JSON.stringify(itens);
    const cmds = [];
    if (atual && atual !== novo) cmds.push(['LPUSH', HIST, atual], ['LTRIM', HIST, 0, 9]);
    cmds.push(['SET', KEY, novo]);
    await L.pipe(cmds);
    return L.enviar(res, 200, { ok: true, itens });
  } catch (err) {
    return L.enviar(res, 500, { erro: 'Falha ao acessar o armazenamento' });
  }
};
