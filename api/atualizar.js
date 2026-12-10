// Atualização dos Excel de treinamentos a partir das listas concluídas. Só com o PIN MESTRE.
// POST /api/atualizar {pin, acao, ...}
//   listar                  -> listas concluídas (físicas e digitais) de todos os departamentos, com presentes e se já foram enviadas
//   enviar {id, destino, tabela, ...}  -> monta o lote (JSON) e manda por e-mail; o Power Automate acrescenta as linhas no Excel
//   enviar com simular:true -> só devolve o lote, sem enviar nem marcar como enviado
// O e-mail usa as variáveis do Vercel: GMAIL_USER, GMAIL_APP_PASSWORD (senha de app), ATU_DESTINO, ATU_CODIGO.
const L = require('./_lib');
const M = require('./_mail');

const depDe = m => (m && m.dep) || 'xi';
const ENV = ['GMAIL_USER', 'GMAIL_APP_PASSWORD', 'ATU_DESTINO', 'ATU_CODIGO'];
const faltando = () => ENV.filter(k => !process.env[k]);
// Canal principal: feed RSS (/api/feed) lido pelo Power Automate. O e-mail fica desligado (o filtro da JDE bloqueia); ATU_USAR_EMAIL=1 religa.
const usarEmail = () => process.env.ATU_USAR_EMAIL === '1' && !faltando().length;
const canal = () => ({ ok: true, canal: usarEmail() ? 'feed+email' : 'feed', faltando: [] });
// Gatilho instantâneo: URL do webhook do Power Automate ("Quando uma solicitação de webhook do Teams é recebida", qualquer pessoa).
const WH_OK = /^https:\/\/[a-z0-9.-]+\.(logic\.azure\.com|powerplatform\.com|powerautomate\.com)(:443)?\/[^\s]+$/i;
async function chamarWebhook(url, lote) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
  try {
    const corpo = {
      type: 'message', loteId: lote.loteId, summary: Buffer.from(JSON.stringify(lote), 'utf8').toString('base64'), // o fluxo lê triggerBody()?['summary']
      attachments: [{ contentType: 'application/vnd.microsoft.card.adaptive', content: { type: 'AdaptiveCard', version: '1.4', body: [{ type: 'TextBlock', text: 'Lote ' + lote.loteId }] } }]
    };
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: ctl.signal });
    return { ok: r.ok, status: r.status };
  } catch (e) { return { ok: false, status: 0 }; } finally { clearTimeout(to); }
}
async function feedTok(novo) {
  let t = novo ? null : await L.redis(['GET', 'atu:feedtok']);
  if (!t) { t = L.novoId() + L.novoId(); await L.redis(['SET', 'atu:feedtok', t]); }
  return t;
}
const TAB_CAD = { colaborador: process.env.ATU_TAB_CADASTRO_COLAB || 'CADASTRO', terceiro: process.env.ATU_TAB_CADASTRO_TERC || 'Tab Terceiros' };
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const normNome = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const ENVIADOS = 'atu:enviados';
const DESCART = 'atu:descartados'; // listas tiradas das pendências (a lista de presença original não é apagada)
const HIST = 'atu:hist'; // histórico de envios (mais recente primeiro)
// O SHECard mostra o nome abreviado (primeiro + um sobrenome); o Excel tem o nome completo. O ID (IDFIXO) é igual nas duas bases.
const SHE_URL = { colaborador: 'https://dmos15.github.io/treinamentos-colaboradores/dados.json', terceiro: 'https://dmos15.github.io/treinamentos-colaboradores/dados_terceiros.json' };
const cacheIds = {};
async function idsShe(destino) {
  const c = cacheIds[destino];
  if (c && Date.now() - c.t < 600000) return c.m;
  const m = {};
  try {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(SHE_URL[destino] + '?' + Date.now(), { signal: ctl.signal, cache: 'no-store' });
    clearTimeout(to);
    if (r.ok) {
      const arr = await r.json(), conta = {};
      (Array.isArray(arr) ? arr : []).forEach(x => {
        const k = normNome(x.COLABORADOR_EXIBICAO), id = String(x.IDFIXO == null ? '' : x.IDFIXO).trim();
        if (!k || !id) return;
        if (m[k] && m[k] !== id) conta[k] = true; else m[k] = id;
      });
      Object.keys(conta).forEach(k => { delete m[k]; }); // nome de exibição repetido: sem ID, o script casa pelo nome
      cacheIds[destino] = { t: Date.now(), m };
    }
  } catch (e) { /* sem ID: o script casa pelo nome */ }
  return m;
}

async function presentes(id, tipo) {
  if (tipo === 'digital') {
    const [pt, sg] = await L.pipe([['HGETALL', `sess:${id}:pt`], ['HKEYS', `sess:${id}:sg`]]);
    const assin = new Set(sg || []);
    return Object.entries(L.pares(pt)).map(([pid, v]) => [pid, L.parse(v) || {}]).filter(([pid]) => assin.has(pid)).sort((a, b) => (a[1].o || 0) - (b[1].o || 0)).map(([, p]) => String(p.n || '').toUpperCase());
  }
  const pt = L.pares(await L.redis(['HGETALL', `hist:${id}:pt`]));
  return Object.values(pt).map(v => L.parse(v) || {}).filter(p => p.pr === 'P').sort((a, b) => (a.o || 0) - (b.o || 0)).map(p => String(p.n || '').toUpperCase());
}

async function concluidas() {
  const out = [];
  const fis = (await L.redis(['ZREVRANGE', 'historico', 0, 299])) || [];
  if (fis.length) {
    const ms = await L.pipe(fis.map(i => ['GET', `hist:${i}`]));
    fis.forEach((i, k) => { const m = L.parse(ms[k]); if (m && m.status === 'concluida') out.push({ id: i, tipo: 'fisica', meta: m }); });
  }
  const dig = (await L.redis(['ZREVRANGE', 'sessoes', 0, 199])) || [];
  if (dig.length) {
    const ms = await L.pipe(dig.map(i => ['GET', `sess:${i}`]));
    dig.forEach((i, k) => { const m = L.parse(ms[k]); if (m && m.encerrada) out.push({ id: i, tipo: 'digital', meta: m }); });
  }
  return out;
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return L.enviar(res, 405, { erro: 'Método não permitido' }); }
    const b = L.corpo(req);
    const auth = await L.autenticar(req, res, b.pin, 'xi');
    if (!auth) return;
    if (!auth.mestre) return L.enviar(res, 403, { erro: 'Esta área exige o PIN mestre.' });

    if (b.acao === 'verificar') return L.enviar(res, 200, { ok: true, email: canal() });

    if (b.acao === 'webhook') { // ver/salvar/remover a URL do webhook (o valor nunca volta inteiro para a tela)
      if (b.url !== undefined) {
        const u = String(b.url || '').trim();
        if (!u) await L.redis(['DEL', 'atu:webhook']);
        else if (!WH_OK.test(u)) return L.enviar(res, 400, { erro: 'Endereço inválido: cole a URL HTTP do gatilho de webhook do Power Automate.' });
        else await L.redis(['SET', 'atu:webhook', u]);
      }
      const u = await L.redis(['GET', 'atu:webhook']);
      let teste = null;
      if (u && b.testar) teste = await chamarWebhook(u, { loteId: 'teste-' + Date.now().toString(36), tipo: 'teste', linhas: [] });
      return L.enviar(res, 200, { ok: true, ativo: !!u, host: u ? new URL(u).host : '', teste });
    }

    if (b.acao === 'feed') { // endereço do feed para colar no gatilho RSS do Power Automate
      const t = await feedTok(!!b.novo);
      const host = req.headers['x-forwarded-host'] || req.headers.host || 'lista-de-presen-a-vert.vercel.app';
      return L.enviar(res, 200, { ok: true, url: 'https://' + host + '/api/feed?t=' + t });
    }

    if (b.acao === 'listar') {
      const todas = await concluidas();
      const [deps, env, des] = await Promise.all([L.getDeps(), L.redis(['HGETALL', ENVIADOS]), L.redis(['HGETALL', DESCART])]);
      const enviados = L.pares(env), descartados = L.pares(des), nomeDep = {};
      deps.forEach(d => { nomeDep[d.id] = d.nome; });
      const base = todas.sort((a, c) => String(c.meta.data || '').localeCompare(String(a.meta.data || '')) || (c.meta.criada || 0) - (a.meta.criada || 0)).slice(0, 80);
      const pres = await Promise.all(base.map(x => presentes(x.id, x.tipo)));
      return L.enviar(res, 200, {
        ok: true, email: canal(),
        listas: base.map((x, k) => ({ id: x.id, tipo: x.tipo, dep: depDe(x.meta), depNome: nomeDep[depDe(x.meta)] || depDe(x.meta), meta: { treinamento: x.meta.treinamento, data: x.meta.data, turma: x.meta.turma, instrutor: x.meta.instrutor, carga: x.meta.carga }, presentes: pres[k], enviado: L.parse(enviados[x.id]), descartada: L.parse(descartados[x.id]) }))
      });
    }

    if (b.acao === 'historico') {
      const itens = (await L.redis(['LRANGE', HIST, 0, 299])) || [];
      return L.enviar(res, 200, { ok: true, itens: itens.map(s => L.parse(s)).filter(Boolean) });
    }

    if (b.acao === 'descartar') { // tira da lista de pendentes (ou devolve, com desfazer:true); não apaga a lista de presença
      const ids = (Array.isArray(b.ids) ? b.ids : [b.id]).map(String).filter(i => L.ID_OK.test(i)).slice(0, 200);
      if (!ids.length) return L.enviar(res, 400, { erro: 'Nenhuma lista informada.' });
      if (b.desfazer) await L.pipe(ids.map(i => ['HDEL', DESCART, i]));
      else await L.pipe(ids.map(i => ['HSET', DESCART, i, JSON.stringify({ em: Date.now() })]));
      return L.enviar(res, 200, { ok: true, qtd: ids.length });
    }

    if (b.acao === 'enviar') {
      const id = String(b.id || '');
      if (!L.ID_OK.test(id)) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
      const destino = b.destino === 'terceiro' ? 'terceiro' : b.destino === 'colaborador' ? 'colaborador' : '';
      if (!destino) return L.enviar(res, 400, { erro: 'Escolha o destino: colaboradores ou terceiros fixos.' });
      const tabela = L.txt(b.tabela, 60);
      if (!tabela) return L.enviar(res, 400, { erro: 'Informe a aba (tabela) de destino no Excel.' });
      const validade = Math.round(Number(b.validade));
      if (!(validade > 0 && validade <= 3650)) return L.enviar(res, 400, { erro: 'Informe a validade do treinamento em dias.' });
      const carga = parseFloat((String(b.carga == null ? '' : b.carga).replace(',', '.').match(/\d+(\.\d+)?/) || [])[0]);

      let m = L.parse(await L.redis(['GET', `hist:${id}`])), tipo = 'fisica';
      if (m && m.status !== 'concluida') return L.enviar(res, 400, { erro: 'A lista ainda não foi concluída.' });
      if (!m) { m = L.parse(await L.redis(['GET', `sess:${id}`])); tipo = 'digital'; if (m && !m.encerrada) return L.enviar(res, 400, { erro: 'A lista ainda não foi encerrada.' }); }
      if (!m) return L.enviar(res, 404, { erro: 'Lista não encontrada' });
      if (!ISO.test(String(m.data || ''))) return L.enviar(res, 400, { erro: 'A lista não tem data válida.' });

      const jaEnv = L.parse(await L.redis(['HGET', ENVIADOS, id]));
      if (jaEnv && !b.reenviar && !b.simular) return L.enviar(res, 409, { erro: 'Esta lista já foi enviada em ' + new Date(jaEnv.em).toLocaleDateString('pt-BR') + '. Marque "enviar de novo" para repetir (linhas repetidas são ignoradas pelo Excel).', jaEnviado: jaEnv });

      const excl = new Set((Array.isArray(b.excluir) ? b.excluir : []).map(normNome));
      const vistosN = new Set();
      const nomes = (await presentes(id, tipo)).filter(n => { const k = normNome(n); if (excl.has(k) || vistosN.has(k)) return false; vistosN.add(k); return true; }); // sem nomes repetidos no lote
      if (!nomes.length) return L.enviar(res, 400, { erro: 'Nenhum presente para enviar.' });

      const v = { INSTRUTOR: L.txt(b.instrutor != null ? b.instrutor : m.instrutor, 80).toUpperCase(), TREINAMENTO: L.txt(b.nomeExcel || m.treinamento, 120).toUpperCase(), VALIDADE: validade };
      if (isFinite(carga) && carga > 0) v['CARGA HORARIA'] = carga;
      const campos = destino === 'terceiro' ? ['TIPO', 'CATEGORIA', 'SUBCATEGORIA', 'MULTIPLICADOR', 'FORNECEDOR'] : ['ORIGEM', 'FORNECEDOR'];
      campos.forEach(c => { const x = L.txt(b.extra && b.extra[c], 60).toUpperCase(); if (x) v[c] = x; });

      const ids = await idsShe(destino);
      const loteId = id + '-' + Date.now().toString(36);
      const lote = { loteId, tipo: destino, tabelaCadastro: TAB_CAD[destino], gerado: new Date().toISOString(), linhas: nomes.map(n => ({ nome: n, id: ids[normNome(n)] || '', treinamento: v.TREINAMENTO, tabela, data: m.data, valores: v })) };
      if (b.simular) return L.enviar(res, 200, { ok: true, simulado: true, lote });

      await feedTok(false);
      await L.redis(['LPUSH', 'atu:feed', JSON.stringify({ loteId, em: Date.now(), lote })]);
      await L.redis(['LTRIM', 'atu:feed', 0, 29]);
      let wh = null;
      const whUrl = await L.redis(['GET', 'atu:webhook']);
      if (whUrl) wh = await chamarWebhook(whUrl, lote);
      if (usarEmail()) {
        try {
          await M.enviarEmail({
            user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD, para: process.env.ATU_DESTINO,
            assunto: `[LISTA-PRESENCA] ${process.env.ATU_CODIGO} ${loteId}`,
            texto: `Lote ${loteId}\nDestino: ${destino === 'terceiro' ? 'terceiros fixos' : 'colaboradores'} · aba ${tabela}\nTreinamento: ${v.TREINAMENTO} · ${m.data}\nPessoas: ${nomes.length}\n`,
            anexoNome: `lote_${loteId}.txt`, anexoConteudo: JSON.stringify(lote)
          });
        } catch (e) { /* o feed já tem o lote; o e-mail é só cópia */ }
      }
      const reg = { em: Date.now(), lote: loteId, destino, tabela, qtd: nomes.length, canal: wh ? (wh.ok ? 'webhook' : 'feed (webhook falhou ' + wh.status + ')') : 'feed' };
      await L.redis(['HSET', ENVIADOS, id, JSON.stringify(reg)]);
      await L.redis(['HDEL', DESCART, id]);
      await L.redis(['LPUSH', HIST, JSON.stringify({ ...reg, id, tipo, treinamento: v.TREINAMENTO, data: m.data, dep: depDe(m), reenvio: !!jaEnv })]);
      await L.redis(['LTRIM', HIST, 0, 299]);
      return L.enviar(res, 200, { ok: true, enviado: reg });
    }
    return L.enviar(res, 400, { erro: 'Ação inválida' });
  } catch (err) {
    return L.enviar(res, 500, { erro: /smtp|ENOTFOUND|ECONN|ETIMEDOUT/i.test(String(err && err.message)) ? 'Falha ao enviar o e-mail (confira GMAIL_USER e a senha de app).' : 'Falha ao acessar o armazenamento' });
  }
};
