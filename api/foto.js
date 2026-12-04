// Envio da FOTO da lista assinada no papel (rota pública: quem tem o link/QR da lista, com ID de 80 bits).
// GET  /api/foto?id=ID          -> {meta resumida} (sem nomes)
// POST /api/foto {id, img}      -> anexa a foto (JPEG) enquanto a lista não estiver concluída
// A conferência e a conclusão são feitas no site, por quem tem o PIN (api/historico.js).
const L = require('./_lib');

const MAX_FOTO = 700000;
const fotoOk = s => typeof s === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= MAX_FOTO;
const resumo = m => ({ treinamento: m.treinamento, data: m.data, turma: m.turma, horario: m.horario, local: m.local, status: m.status, comFoto: !!m.fotoEm });

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      const id = String((req.query && req.query.id) || '');
      if (!L.ID_OK.test(id)) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
      const m = L.parse(await L.redis(['GET', `hist:${id}`]));
      if (!m) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
      return L.enviar(res, 200, { ok: true, meta: resumo(m) });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return L.enviar(res, 405, { erro: 'Método não permitido' }); }
    const b = L.corpo(req), id = String(b.id || '');
    if (!L.ID_OK.test(id)) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
    const m = L.parse(await L.redis(['GET', `hist:${id}`]));
    if (!m) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
    if (m.status === 'concluida') return L.enviar(res, 403, { erro: 'Esta lista já foi concluída.' });
    if (!fotoOk(b.img)) return L.enviar(res, 400, { erro: 'Foto inválida ou muito grande.' });
    await L.pipe([['SET', `hist:${id}:ft`, b.img], ['SET', `hist:${id}`, JSON.stringify({ ...m, fotoEm: Date.now() })]]);
    return L.enviar(res, 200, { ok: true });
  } catch (err) {
    return L.enviar(res, 500, { erro: 'Falha ao acessar o armazenamento' });
  }
};
