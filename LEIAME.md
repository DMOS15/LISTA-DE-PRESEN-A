# Lista de Presença (FRM-01-032)

Site: https://lista-de-presen-a-vert.vercel.app

- Páginas: `index.html` (site), `assinar.html` (assinatura no celular), `foto.html` (foto da lista impressa), `manual.html` (manual).
- API (Vercel Functions + Upstash Redis): pasta `api/`.
- Visual: JDE Peet's Corporate Identity Guidelines (jul/2024).
- Acesso: Gerar listas, Presença digital, Presença física e Cadastros não pedem PIN. Histórico pede o PIN do departamento; Atualização, o PIN mestre (`GESTAO_PIN`).
- Cadastros abertos: sem PIN não é possível excluir mais de 3 itens de uma vez nem desfazer publicações (o servidor guarda 10 versões).
- Atualização do Excel: envio por e-mail para o Power Automate (aba Atualização).
