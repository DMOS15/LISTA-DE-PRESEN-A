// Cadastro de instrutores compartilhado (Vercel Function + Upstash Redis).
// GET  /api/instrutores                  -> { ok:true, itens:[{id,nome,dep}]|null }  (leitura pública)
// POST /api/instrutores {itens, pin?, dep?} -> grava. Sem PIN qualquer um edita (sem apagar mais de 3 de uma vez).
// Guarda as 10 versões anteriores em catalogo-instrutores-historico.
const L = require('./_lib');
const KEY = 'catalogo-instrutores';

function validar(itens) {
  if (!Array.isArray(itens) || itens.length > 300) return null;
  const out = [];
  for (const x of itens) {
    const nome = L.txt(x && x.nome, 80).replace(/\s+/g, ' ').toUpperCase();
    const id = Number.isInteger(x && x.id) ? x.id : out.length + 1;
    if (!nome) return null;
    const dep = /^[a-z0-9-]{1,20}$/.test(String((x && x.dep) || '')) ? x.dep : 'xi';
    out.push({ id, nome, dep });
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
    if (!auth.mestre && !auth.anon && !auth.dep) return L.enviar(res, 400, { erro: 'Departamento inválido' });
    const novos = validar(b.itens);
    if (!novos) return L.enviar(res, 400, { erro: 'Dados inválidos' });
    const atual = await L.redis(['GET', KEY]);
    const bloq = L.protegerExclusao(L.parse(atual) || [], novos, auth);
    if (bloq) return L.enviar(res, 403, { erro: bloq });
    const itens = auth.anon ? novos : L.mesclarDep(L.parse(atual) || [], novos, auth);
    const novo = JSON.stringify(itens), cmds = [];
    if (atual && atual !== novo) cmds.push(['LPUSH', 'catalogo-instrutores-historico', atual], ['LTRIM', 'catalogo-instrutores-historico', 0, 9]);
    cmds.push(['SET', KEY, novo]);
    await L.pipe(cmds);
    return L.enviar(res, 200, { ok: true, itens });
  } catch (err) {
    return L.enviar(res, 500, { erro: 'Falha ao acessar o armazenamento' });
  }
};
