// Feed RSS dos lotes de atualização do Excel, lido pelo Power Automate (conector RSS, gratuito).
// Substitui o e-mail, que o filtro da JDE bloqueia. GET /api/feed?t=<código do feed>
// O código fica no armazenamento (atu:feedtok) e aparece só na aba Atualização (PIN mestre).
// Cada item traz o lote em base64 no <description>; itens somem depois de 7 dias.
const crypto = require('crypto');
const L = require('./_lib');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

module.exports = async (req, res) => {
  try {
    const t = String((req.query && req.query.t) || '');
    const tok = await L.redis(['GET', 'atu:feedtok']);
    if (!tok || !t || !igual(t, tok)) { res.setHeader('Cache-Control', 'no-store'); return res.status(404).send('Not found'); }
    if (req.query && req.query.diag === '1') { // diagnóstico: quando o feed foi lido e por quem (sem dados pessoais)
      const hits = ((await L.redis(['LRANGE', 'atu:feedhits', 0, 49])) || []).map(x => L.parse(x));
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ agora: new Date().toISOString(), hits });
    }
    const lim = Date.now() - 7 * 86400000;
    const itens = ((await L.redis(['LRANGE', 'atu:feed', 0, 29])) || []).map(s => L.parse(s)).filter(x => x && x.em > lim && x.lote);
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Lista de presença - lotes</title><link>https://lista-de-presen-a-vert.vercel.app/</link><description>Lotes para o Excel de treinamentos</description><ttl>1</ttl>'
      + itens.map(x => '<item><title>' + esc('[LISTA-PRESENCA] ' + x.loteId) + '</title><guid isPermaLink="false">' + esc(x.loteId) + '</guid><link>https://lista-de-presen-a-vert.vercel.app/#' + esc(x.loteId) + '</link><pubDate>' + new Date(x.em).toUTCString() + '</pubDate><description>' + Buffer.from(JSON.stringify(x.lote), 'utf8').toString('base64') + '</description></item>').join('')
      + '</channel></rss>';
    try {
      await L.redis(['LPUSH', 'atu:feedhits', JSON.stringify({ em: new Date().toISOString(), ua: String(req.headers['user-agent'] || '').slice(0, 120), n: itens.length, ims: req.headers['if-modified-since'] || '', inm: req.headers['if-none-match'] || '' })]);
      await L.redis(['LTRIM', 'atu:feedhits', 0, 49]);
    } catch (e) { /* diagnóstico não pode derrubar o feed */ }
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    return res.status(200).send(xml);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).send('erro');
  }
};
