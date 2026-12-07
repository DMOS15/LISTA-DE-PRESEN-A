// Envio de e-mail por SMTP (Gmail, porta 465 com TLS), sem dependências externas.
// Usa a "senha de app" do Gmail (variável do Vercel), nunca a senha da conta.
const tls = require('tls');

function lerResposta(sock, tempo) {
  return new Promise((ok, falha) => {
    let buf = '';
    const t = setTimeout(() => { sock.removeListener('data', on); falha(new Error('smtp-timeout')); }, tempo || 15000);
    const on = d => {
      buf += d.toString('utf8');
      const linhas = buf.split('\r\n').filter(Boolean);
      const ult = linhas[linhas.length - 1] || '';
      if (/^\d{3} /.test(ult) && buf.endsWith('\r\n')) { clearTimeout(t); sock.removeListener('data', on); ok({ codigo: parseInt(ult.slice(0, 3), 10), texto: buf }); }
    };
    sock.on('data', on);
  });
}
const b64 = s => Buffer.from(s, 'utf8').toString('base64');
const quebra = s => (s.match(/.{1,76}/g) || []).join('\r\n');
const cab = s => /^[\x20-\x7e]*$/.test(s) ? s : '=?UTF-8?B?' + b64(s) + '?=';

function montarMensagem({ de, para, assunto, texto, anexoNome, anexoConteudo }) {
  const lim = 'lim_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  const partes = [
    'From: EQUIPE SHE <' + de + '>', 'To: ' + para, 'Subject: ' + cab(assunto), 'MIME-Version: 1.0', 'Message-ID: <' + lim + '@lista-de-presen-a-vert.vercel.app>', 'Date: ' + new Date().toUTCString(),
    'Content-Type: multipart/mixed; boundary="' + lim + '"', '',
    '--' + lim, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', quebra(b64(texto)), '',
    '--' + lim, 'Content-Type: text/plain; charset=UTF-8; name="' + anexoNome + '"', 'Content-Transfer-Encoding: base64',
    'Content-Disposition: attachment; filename="' + anexoNome + '"', '', quebra(b64(anexoConteudo)), '',
    '--' + lim + '--', ''
  ];
  return partes.join('\r\n');
}

async function enviarEmail(o) {
  const host = o.host || 'smtp.gmail.com', port = o.port || 465;
  const sock = tls.connect({ host, port, servername: host });
  await new Promise((ok, falha) => { sock.once('secureConnect', ok); sock.once('error', falha); });
  const erro = e => { try { sock.destroy(); } catch (x) {} throw e; };
  const cmd = async (linha, esperado) => {
    if (linha !== null) sock.write(linha + '\r\n');
    const r = await lerResposta(sock);
    if (esperado && !esperado.includes(r.codigo)) throw new Error('smtp ' + r.codigo);
    return r;
  };
  try {
    await cmd(null, [220]);
    await cmd('EHLO lista-de-presen-a-vert.vercel.app', [250]);
    await cmd('AUTH LOGIN', [334]);
    await cmd(b64(o.user), [334]);
    await cmd(b64(o.pass), [235]);
    await cmd('MAIL FROM:<' + o.user + '>', [250]);
    await cmd('RCPT TO:<' + o.para + '>', [250, 251]);
    await cmd('DATA', [354]);
    const msg = montarMensagem({ de: o.user, para: o.para, assunto: o.assunto, texto: o.texto, anexoNome: o.anexoNome, anexoConteudo: o.anexoConteudo });
    sock.write(msg.replace(/\r\n\./g, '\r\n..') + '\r\n.\r\n');
    await cmd(null, [250]);
    await cmd('QUIT').catch(() => {});
    sock.end();
  } catch (e) { erro(e); }
}
module.exports = { enviarEmail, montarMensagem };
