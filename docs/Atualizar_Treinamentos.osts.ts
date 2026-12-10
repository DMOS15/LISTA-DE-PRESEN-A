// Office Script: Atualizar_Treinamentos (JDE Piumhi SHE)
// Usado pelo fluxo "LISTA DE PRESENÇA" do Power Automate nos DOIS Excel oficiais
// (Treinamentos obrigatórios SHE-QUALID: colaboradores e terceiros fixos).
//
// O que faz, para cada pessoa do lote enviado pelo site:
//   1. Procura o nome no cadastro (aba CADASTRO ou Tab Terceiros). Se não achar, devolve em "pendentes".
//   2. Na aba do treinamento, se já existe linha da pessoa com a mesma data de treinamento, ignora (duplicada).
//   3. Acrescenta UMA linha no fim da tabela (copia a última linha: fórmulas, formatos, origem, fornecedor...
//      e troca só NOME, TREINADO EM, CONDIÇÃO, INSTRUTOR, TREINAMENTO, VALIDADE, CARGA HORARIA e LINK).
//   4. Se a pessoa tinha registro anterior APROVADO, muda a CONDIÇÃO dele para RECICLADO.
//      (Se já existir um registro APROVADO mais novo, a linha nova entra como RECICLADO.)
// Nada é baixado, substituído ou reenviado: o script mexe no arquivo no lugar onde ele está.

interface Linha {
  nome: string;
  id?: string; // IDFIXO do SHECard (colaborador) ou ID T-000 (terceiro); o nome do SHECard vem abreviado
  treinamento: string;
  tabela: string;
  data: string; // AAAA-MM-DD
  valores: { [chave: string]: string | number };
}

interface Lote {
  loteId: string;
  tipo: string; // "colaborador" | "terceiro"
  linhas: Linha[];
}

interface Pessoa {
  nome: string; // nome completo, como está no cadastro
  id: string;
  ativo: boolean;
  partes: string[]; // nome sem DE/DA/DO..., normalizado
}

// Só dados (o Office Scripts não deixa guardar objetos da API em variáveis de objeto)
interface Aba {
  cab: string[];
  vals: (string | number | boolean)[][];
}

function norm(s: string | number | boolean): string {
  return String(s === undefined || s === null ? "" : s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim();
}

function serial(iso: string): number {
  const p = iso.split("-").map(Number);
  return Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(1899, 11, 30)) / 86400000);
}

const LIGACAO = ["DE", "DA", "DO", "DAS", "DOS", "E"];

function partesDe(nome: string): string[] {
  return norm(nome)
    .split(" ")
    .filter((t) => t !== "" && LIGACAO.indexOf(t) < 0);
}

// Acha a pessoa no cadastro: 1) pelo ID, 2) pelo nome completo igual, 3) por primeiro + último nome.
// O SHECard mostra o nome abreviado (primeiro + um sobrenome); o Excel guarda o nome completo.
function resolver(l: Linha, cad: Pessoa[]): { p?: Pessoa; erro?: string } {
  const id = String(l.id === undefined || l.id === null ? "" : l.id).trim();
  if (id) {
    const porId = cad.filter((x) => x.id === id);
    if (porId.length === 1) return { p: porId[0] };
  }
  const alvo = norm(l.nome);
  let cand = cad.filter((x) => norm(x.nome) === alvo);
  if (cand.length === 0) {
    const pt = partesDe(l.nome);
    if (pt.length >= 2) {
      const primeiro = pt[0];
      const ultimo = pt[pt.length - 1];
      cand = cad.filter(
        (x) => x.partes.length >= 2 && x.partes[0] === primeiro && x.partes[x.partes.length - 1] === ultimo
      );
    }
  }
  if (cand.length === 1) return { p: cand[0] };
  if (cand.length === 0) return { erro: "nome não encontrado no cadastro" };
  const ativos = cand.filter((x) => x.ativo);
  if (ativos.length === 1) return { p: ativos[0] };
  return { erro: "nome ambíguo no cadastro (" + cand.slice(0, 3).map((x) => x.nome).join(" / ") + ")" };
}

// Acha a aba pelo nome. Aceita abreviação: "MANUSEIO DE PRODUTO QUIMICO" acha "MANUSEIO PROD. QUIM."
// (cada palavra da aba é o começo da palavra pedida, ignorando DE/DA/DO e pontos). Só usa se houver uma única aba assim.
// Sem .find/.map em objetos do Excel: o Office Scripts não aceita (erro "findAsync is not a function").
function palavrasAba(nome: string): string[] {
  const out: string[] = [];
  const ps = norm(String(nome).replace(/[.\-_]/g, " ")).split(" ");
  for (let i = 0; i < ps.length; i++) if (ps[i] !== "" && LIGACAO.indexOf(ps[i]) < 0) out.push(ps[i]);
  return out;
}
function acharAba(wb: ExcelScript.Workbook, nome: string): ExcelScript.Worksheet | undefined {
  const direta = wb.getWorksheet(nome);
  if (direta) return direta;
  const alvo = norm(nome);
  const pedido = palavrasAba(nome);
  const abas = wb.getWorksheets();
  let achada: ExcelScript.Worksheet | undefined = undefined;
  let parecidas = 0;
  for (let i = 0; i < abas.length; i++) {
    const nm = abas[i].getName();
    if (norm(nm) === alvo) return abas[i];
    const pa = palavrasAba(nm);
    if (pa.length !== pedido.length || pa.length === 0) continue;
    let ok = true;
    for (let k = 0; k < pa.length; k++) {
      if (pedido[k].indexOf(pa[k]) !== 0 && pa[k].indexOf(pedido[k]) !== 0) { ok = false; break; }
    }
    if (ok) { parecidas++; achada = abas[i]; }
  }
  return parecidas === 1 ? achada : undefined;
}

function main(workbook: ExcelScript.Workbook, loteJson: string): string {
  const lote: Lote = JSON.parse(loteJson);
  const res = {
    loteId: lote.loteId,
    adicionadas: 0,
    recicladas: 0,
    duplicadas: 0,
    pendentes: [] as string[],
  };

  // ---- cadastro ----
  const nomeCad = lote.tipo === "terceiro" ? "Tab Terceiros" : "CADASTRO";
  const wsCad = acharAba(workbook, nomeCad);
  if (!wsCad || wsCad.getTables().length === 0) {
    return JSON.stringify({ erro: "Aba de cadastro não encontrada: " + nomeCad });
  }
  const tbCad = wsCad.getTables()[0];
  const cabCadBruto = tbCad.getHeaderRowRange().getValues()[0];
  const cabCad: string[] = [];
  for (let i = 0; i < cabCadBruto.length; i++) cabCad.push(norm(cabCadBruto[i]));
  let iNomeCad = cabCad.indexOf(norm("NOME"));
  if (iNomeCad < 0) iNomeCad = cabCad.indexOf(norm("NOME COMPLETO"));
  if (iNomeCad < 0) return JSON.stringify({ erro: "Coluna de nome não encontrada no cadastro." });
  let iIdCad = cabCad.indexOf(norm("IDFIXO"));
  if (iIdCad < 0) iIdCad = cabCad.indexOf(norm("ID"));
  let iStCad = cabCad.indexOf(norm("STATUS"));
  if (iStCad < 0) iStCad = cabCad.indexOf(norm("STATUS GERAL"));
  const cadastro: Pessoa[] = [];
  const linhasCad = tbCad.getRangeBetweenHeaderAndTotal().getValues();
  for (let i = 0; i < linhasCad.length; i++) {
    const r = linhasCad[i];
    const n = String(r[iNomeCad]).trim();
    if (!n) continue;
    cadastro.push({
      nome: n,
      id: iIdCad >= 0 ? String(r[iIdCad]).trim() : "",
      ativo: iStCad >= 0 && norm(r[iStCad]) === "ATIVO",
      partes: partesDe(n),
    });
  }

  // ---- linhas do lote ----
  const abas: { [nome: string]: Aba } = {};

  for (const l of lote.linhas) {
    const achou = resolver(l, cadastro);
    if (!achou.p) {
      res.pendentes.push(l.nome + ": " + achou.erro);
      continue;
    }
    const nomeOk = achou.p.nome;

    const ws = acharAba(workbook, l.tabela);
    if (!ws || ws.getTables().length === 0) {
      res.pendentes.push(l.nome + ": aba/tabela não encontrada (" + l.tabela + ")");
      continue;
    }
    const tabela = ws.getTables()[0];
    const chaveAba = ws.getName();
    if (!abas[chaveAba]) {
      const cabBruto = tabela.getHeaderRowRange().getValues()[0];
      const cabN: string[] = [];
      for (let i = 0; i < cabBruto.length; i++) cabN.push(norm(cabBruto[i]));
      abas[chaveAba] = {
        cab: cabN,
        vals: tabela.getRowCount() > 0 ? tabela.getRangeBetweenHeaderAndTotal().getValues() : [],
      };
    }
    const aba = abas[chaveAba];
    if (aba.vals.length === 0) {
      res.pendentes.push(l.nome + ": tabela " + chaveAba + " está vazia (preencha a 1ª linha à mão)");
      continue;
    }

    const cab = aba.cab;
    const iNome = cab.indexOf(norm("NOME"));
    const iData = cab.indexOf(norm("TREINADO EM"));
    const iCond = cab.indexOf(norm("CONDIÇÃO"));
    if (iNome < 0 || iData < 0 || iCond < 0) {
      res.pendentes.push(l.nome + ": colunas NOME/TREINADO EM/CONDIÇÃO não encontradas em " + chaveAba);
      continue;
    }

    const dataNova = serial(l.data);
    const alvo = norm(nomeOk);
    const anteriores: number[] = [];
    let jaTem = false;
    let temMaisNovo = false;
    for (let k = 0; k < aba.vals.length; k++) {
      const r = aba.vals[k];
      if (norm(r[iNome]) !== alvo) continue;
      const d = Number(r[iData]);
      if (d === dataNova) jaTem = true;
      if (norm(r[iCond]) === "APROVADO") {
        if (d > dataNova) temMaisNovo = true;
        else if (d < dataNova) anteriores.push(k);
      }
    }
    if (jaTem) {
      res.duplicadas++;
      continue;
    }

    // ---- valores que mudam na linha nova ----
    const modeloVals = aba.vals[aba.vals.length - 1];
    const v = l.valores || {};
    const nova = modeloVals.slice();
    const trocar: { [col: number]: string | number } = {};
    const marcar = (cabNome: string, valor: string | number) => {
      const j = cab.indexOf(norm(cabNome));
      if (j >= 0) { trocar[j] = valor; nova[j] = valor; }
    };
    marcar("NOME", nomeOk);
    marcar("TREINADO EM", dataNova);
    marcar("CONDIÇÃO", temMaisNovo ? "RECICLADO" : "APROVADO");
    if (v["INSTRUTOR"] !== undefined && String(v["INSTRUTOR"]) !== "") marcar("INSTRUTOR", v["INSTRUTOR"]);
    if (v["VALIDADE"] !== undefined) marcar("VALIDADE", v["VALIDADE"]);
    if (v["CARGA HORARIA"] !== undefined) marcar("CARGA HORARIA", v["CARGA HORARIA"]);
    ["ORIGEM", "FORNECEDOR", "TIPO", "CATEGORIA", "SUBCATEGORIA", "MULTIPLICADOR"].forEach((c) => {
      if (v[c] !== undefined && String(v[c]) !== "") marcar(c, v[c]);
    });
    // TREINAMENTO: mantém o nome que a aba já usa (copiado da última linha); cada aba é um treinamento só.
    if (cab.indexOf(norm("TREINAMENTO")) >= 0 && String(modeloVals[cab.indexOf(norm("TREINAMENTO"))]).trim() === "") {
      marcar("TREINAMENTO", String(v["TREINAMENTO"] || l.treinamento || ""));
    }
    const iLink = cab.indexOf(norm("LINK"));
    if (iLink >= 0) { trocar[iLink] = ""; nova[iLink] = ""; }

    // ---- registros anteriores viram RECICLADO (antes de mexer na tabela) ----
    if (!temMaisNovo && anteriores.length) {
      const corpoAntes = tabela.getRangeBetweenHeaderAndTotal();
      for (const k of anteriores) {
        corpoAntes.getCell(k, iCond).setValue("RECICLADO");
        aba.vals[k][iCond] = "RECICLADO";
        res.recicladas++;
      }
    }

    // ---- acrescenta a linha numa operação só (sem copyFrom, que falhava com vários envios ao mesmo tempo):
    // colunas com fórmula recebem a fórmula da última linha (R1C1, então ajusta para a linha nova); as demais, o valor.
    const ultima = tabela.getRangeBetweenHeaderAndTotal().getLastRow();
    const formR1 = ultima.getFormulasR1C1()[0];
    const linhaNova: (string | number | boolean)[] = [];
    for (let j = 0; j < cab.length; j++) {
      const f = String(formR1[j]);
      if (f.charAt(0) === "=" && trocar[j] === undefined) linhaNova.push(f);
      else if (j === iLink) linhaNova.push("");
      else linhaNova.push(trocar[j] !== undefined ? trocar[j] : nova[j]);
    }
    const constantes: (string | number | boolean)[] = [];
    for (let j = 0; j < linhaNova.length; j++) constantes.push(String(linhaNova[j]).charAt(0) === "=" ? "" : linhaNova[j]);
    tabela.addRow(-1, constantes);
    const novaLinha = tabela.getRangeBetweenHeaderAndTotal().getLastRow();
    novaLinha.setFormulasR1C1([linhaNova]);
    if (iLink >= 0) novaLinha.getCell(0, iLink).clear(ExcelScript.ClearApplyTo.hyperlinks);

    aba.vals.push(nova);
    res.adicionadas++;
  }

  return JSON.stringify(res);
}
