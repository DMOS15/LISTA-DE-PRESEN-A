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
  const cadastro: { [chave: string]: string } = {};
  tbCad.getRangeBetweenHeaderAndTotal().getValues().forEach((r) => {
    const n = String(r[iNomeCad]).trim();
    if (n) cadastro[norm(n)] = n;
  });

  // ---- linhas do lote ----
  const abas: { [nome: string]: Aba | null } = {};

  for (const l of lote.linhas) {
    const nomeOk = cadastro[norm(l.nome)];
    if (!nomeOk) {
      res.pendentes.push(l.nome + ": nome não encontrado no cadastro");
      continue;
    }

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
