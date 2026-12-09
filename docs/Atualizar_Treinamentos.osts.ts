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

interface Aba {
  tabela: ExcelScript.Table;
  cab: string[];
  vals: (string | number | boolean)[][];
  modelo: ExcelScript.Range; // última linha original da tabela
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

function acharAba(wb: ExcelScript.Workbook, nome: string): ExcelScript.Worksheet | undefined {
  const direta = wb.getWorksheet(nome);
  if (direta) return direta;
  const alvo = norm(nome);
  return wb.getWorksheets().find((w) => norm(w.getName()) === alvo);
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
  const cabCad = tbCad.getHeaderRowRange().getValues()[0].map((h) => norm(h));
  let iNomeCad = cabCad.indexOf("NOME");
  if (iNomeCad < 0) iNomeCad = cabCad.indexOf("NOME COMPLETO");
  if (iNomeCad < 0) return JSON.stringify({ erro: "Coluna de nome não encontrada no cadastro." });
  let iIdCad = cabCad.indexOf("IDFIXO");
  if (iIdCad < 0) iIdCad = cabCad.indexOf("ID");
  let iStCad = cabCad.indexOf("STATUS");
  if (iStCad < 0) iStCad = cabCad.indexOf("STATUS GERAL");
  const cadastro: Pessoa[] = [];
  tbCad.getRangeBetweenHeaderAndTotal().getValues().forEach((r) => {
    const n = String(r[iNomeCad]).trim();
    if (!n) return;
    cadastro.push({
      nome: n,
      id: iIdCad >= 0 ? String(r[iIdCad]).trim() : "",
      ativo: iStCad >= 0 && norm(r[iStCad]) === "ATIVO",
      partes: partesDe(n),
    });
  });

  // ---- linhas do lote ----
  const abas: { [nome: string]: Aba | null } = {};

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
    const chaveAba = ws.getName();
    if (abas[chaveAba] === undefined) {
      const tabela = ws.getTables()[0];
      const corpo = tabela.getRangeBetweenHeaderAndTotal();
      const vals = corpo.getValues();
      abas[chaveAba] =
        vals.length === 0
          ? null
          : {
              tabela: tabela,
              cab: tabela.getHeaderRowRange().getValues()[0].map((h) => norm(h)),
              vals: vals,
              modelo: corpo.getLastRow(),
            };
    }
    const aba = abas[chaveAba];
    if (!aba) {
      res.pendentes.push(l.nome + ": tabela " + chaveAba + " está vazia (preencha a 1ª linha à mão)");
      continue;
    }

    const cab = aba.cab;
    const iNome = cab.indexOf("NOME");
    const iData = cab.indexOf("TREINADO EM");
    const iCond = cab.indexOf("CONDIÇÃO");
    if (iNome < 0 || iData < 0 || iCond < 0) {
      res.pendentes.push(l.nome + ": colunas NOME/TREINADO EM/CONDIÇÃO não encontradas em " + chaveAba);
      continue;
    }

    const dataNova = serial(l.data);
    const alvo = norm(nomeOk);
    const anteriores: number[] = [];
    let jaTem = false;
    let temMaisNovo = false;
    aba.vals.forEach((r, k) => {
      if (norm(r[iNome]) !== alvo) return;
      const d = Number(r[iData]);
      if (d === dataNova) jaTem = true;
      if (norm(r[iCond]) === "APROVADO") {
        if (d > dataNova) temMaisNovo = true;
        else if (d < dataNova) anteriores.push(k);
      }
    });
    if (jaTem) {
      res.duplicadas++;
      continue;
    }

    // ---- nova linha ----
    const corpoAtual = aba.tabela.getRangeBetweenHeaderAndTotal();
    const novaLinha = aba.tabela.addRow(-1, cab.map(() => "")).getRange();
    novaLinha.copyFrom(aba.modelo, ExcelScript.RangeCopyType.all);

    const modeloVals = aba.vals[aba.vals.length - 1];
    const v = l.valores || {};
    const nova = modeloVals.slice();
    const por = (cabNome: string, valor: string | number) => {
      const j = cab.indexOf(cabNome);
      if (j < 0) return;
      novaLinha.getCell(0, j).setValue(valor);
      nova[j] = valor;
    };

    por("NOME", nomeOk);
    por("TREINADO EM", dataNova);
    por("CONDIÇÃO", temMaisNovo ? "RECICLADO" : "APROVADO");
    if (v["INSTRUTOR"] !== undefined && String(v["INSTRUTOR"]) !== "") por("INSTRUTOR", v["INSTRUTOR"]);
    if (v["VALIDADE"] !== undefined) por("VALIDADE", v["VALIDADE"]);
    if (v["CARGA HORARIA"] !== undefined) por("CARGA HORARIA", v["CARGA HORARIA"]);
    // extras opcionais (se o site mandou): sobrescrevem o que veio copiado da linha modelo
    ["ORIGEM", "FORNECEDOR", "TIPO", "CATEGORIA", "SUBCATEGORIA", "MULTIPLICADOR"].forEach((c) => {
      if (v[c] !== undefined && String(v[c]) !== "") por(c, v[c]);
    });
    // mantém o nome do treinamento já usado na aba, quando for o mesmo treinamento
    const tNovo = norm(String(v["TREINAMENTO"] || l.treinamento || ""));
    const iTrein = cab.indexOf("TREINAMENTO");
    if (iTrein >= 0 && tNovo) {
      const tAntigo = norm(modeloVals[iTrein]);
      const mesmo = tAntigo && (tAntigo.indexOf(tNovo) >= 0 || tNovo.indexOf(tAntigo) >= 0);
      if (!mesmo) por("TREINAMENTO", String(v["TREINAMENTO"] || l.treinamento));
    }
    // o LINK da linha modelo não vale para a linha nova
    const iLink = cab.indexOf("LINK");
    if (iLink >= 0) {
      const c = novaLinha.getCell(0, iLink);
      c.clear(ExcelScript.ClearApplyTo.contents);
      c.clear(ExcelScript.ClearApplyTo.hyperlinks);
      nova[iLink] = "";
    }

    // ---- registros anteriores viram RECICLADO ----
    if (!temMaisNovo) {
      anteriores.forEach((k) => {
        corpoAtual.getCell(k, iCond).setValue("RECICLADO");
        aba.vals[k][iCond] = "RECICLADO";
        res.recicladas++;
      });
    }

    aba.vals.push(nova);
    res.adicionadas++;
  }

  return JSON.stringify(res);
}
