// Avaliações do onboarding (integração). O gabarito (c = índice da alternativa certa) fica só no servidor.
// As perguntas seguem a apresentação Onboarding_SHE_2027 (slides 1 a 32 = Segurança; 33 a 51 = Meio Ambiente).
const PROVAS = {
  seg: {
    titulo: 'Avaliação de Segurança',
    minimo: 70,
    perguntas: [
      { q: 'Quando a Permissão de Trabalho (PT) deve ser aberta?', o: ['Antes de iniciar atividades não rotineiras ou de alto risco', 'Somente quando o supervisor estiver presente', 'Depois que a atividade começar, para registrar o que foi feito', 'Apenas em trabalhos com eletricidade'], c: 0 },
      { q: 'Toda Permissão de Trabalho exige qual análise de risco?', o: ['BOS (observação comportamental)', 'WLMRA (avaliação de risco de último minuto por escrito)', '5 Porquês', 'Calendário de segurança'], c: 1 },
      { q: 'Para realizar trabalho em altura, a pessoa precisa:', o: ['Ter experiência e usar o cinto quando achar necessário', 'Pedir autorização verbal ao colega mais próximo', 'Ser habilitada na NR-35, com PT e WLMRA autorizadas, EPIs e meio de acesso adequados', 'Apenas usar capacete e luvas'], c: 2 },
      { q: 'O que significa LOTOTO?', o: ['Limpar, organizar, testar e operar', 'Bloqueio, etiquetagem e teste das fontes de energia', 'Liberar a máquina para o próximo turno', 'Lista de ocorrências do turno'], c: 1 },
      { q: 'Na etapa de teste do LOTOTO (Try Out), a máquina respondeu ao comando de partida. O que fazer?', o: ['Continuar a intervenção com cuidado', 'Chamar outra pessoa para segurar o botão', 'Retirar a etiqueta e tentar de novo', 'Não intervir: o bloqueio falhou e o isolamento precisa ser revisado'], c: 3 },
      { q: 'Em uma emergência no torrador (Safety Standard), o correto é:', o: ['Não intervir no sistema automático de segurança e seguir o Plano de Atendimento a Emergências', 'Desligar o sistema automático para resolver mais rápido', 'Abrir o torrador para verificar o que aconteceu', 'Anular os dispositivos de segurança até a situação normalizar'], c: 0 },
      { q: 'Sobre o telefone celular, qual regra vale na fábrica?', o: ['Pode ser usado em qualquer lugar, desde que com fone', 'É proibido portar celular nas áreas produtivas; nas demais áreas, use-o parado', 'Só é proibido durante a noite', 'Pode ser usado andando, desde que com atenção'], c: 1 },
      { q: 'Sobre a recusa ao trabalho, é correto afirmar:', o: ['Só o supervisor pode recusar uma atividade', 'Recusar uma atividade gera punição automática', 'Todo associado e prestador pode e deve recusar uma atividade de risco sem treinamento, autorização ou controles, comunicando o supervisor ou a SHE', 'A recusa só vale para terceiros'], c: 2 },
      { q: 'Quando o alarme de emergência toca (etapa 1), o que a população geral faz?', o: ['Sai correndo para a rua', 'Mantém as atividades em estado de atenção e só evacua quando o brigadista indicar', 'Vai até o painel da central de alarme', 'Volta para casa'], c: 1 },
      { q: 'Na evacuação geral, para onde as pessoas devem ir?', o: ['Para o refeitório', 'Para o estacionamento dos fundos', 'Para um dos pontos de encontro: a recepção ou a frente da entrada do galpão', 'Cada um escolhe o local que achar mais seguro'], c: 2 }
    ]
  },
  amb: {
    titulo: 'Avaliação de Meio Ambiente',
    minimo: 70,
    perguntas: [
      { q: 'Nos indicadores ambientais, como o consumo de água é medido?', o: ['Em litros por colaborador', 'Em m³ por tonelada produzida', 'Em GJ por tonelada produzida', 'Em tCO2e por mês'], c: 1 },
      { q: 'Na coleta seletiva, a lixeira azul é para:', o: ['Plástico', 'Vidro', 'Papel e papelão', 'Metal'], c: 2 },
      { q: 'Um pano sujo de óleo deve ir para qual lixeira?', o: ['Laranja (resíduo perigoso)', 'Cinza (lixo comum)', 'Vermelha (plástico)', 'Azul (papel)'], c: 0 },
      { q: 'Papel molhado e guardanapos usados vão para:', o: ['Azul (papel e papelão)', 'Cinza (lixo comum)', 'Laranja (resíduo perigoso)', 'Verde (vidro)'], c: 1 },
      { q: 'Qual destes resíduos NÃO vai para a coleta seletiva?', o: ['Papelão', 'Sucata de metal', 'Madeira', 'Película do café'], c: 3 },
      { q: 'O kit de emergência ambiental está sem lacre ou com itens faltando. O que fazer?', o: ['Nada, ele só é usado em emergência', 'Abrir um desvio de SHE no DMOS', 'Levar o kit para casa para completar', 'Jogar o kit fora'], c: 1 },
      { q: 'Ao conter um vazamento de produto químico, o objetivo é:', o: ['Lavar o local com bastante água', 'Esperar o produto secar', 'Cercar o vazamento para não atingir ralos e o solo', 'Empurrar o produto para o ralo mais próximo'], c: 2 },
      { q: 'Viu um vazamento de água, óleo ou ar comprimido. Como reportar?', o: ['Pelas Etiquetas de SHE', 'Não precisa reportar se for pequeno', 'Só no final do mês', 'Apenas avisar um colega'], c: 0 },
      { q: 'Qual destas atitudes está correta?', o: ['Misturar resíduos comuns com perigosos para economizar lixeiras', 'Descartar restos de produtos perigosos no esgoto', 'Nunca misturar resíduos não perigosos com resíduos perigosos', 'Deixar derramamentos para a limpeza do fim do dia'], c: 2 },
      { q: 'Segundo os Earth Saving Commitments, o melhor resíduo é:', o: ['O que vai para o aterro', 'O que é reciclado', 'O que é queimado', 'Aquele que não foi gerado'], c: 3 }
    ]
  }
};
module.exports = { PROVAS };
