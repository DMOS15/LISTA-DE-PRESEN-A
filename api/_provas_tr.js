// Avaliações dos treinamentos do catálogo (id cN = mesmo id do catálogo). Nível básico, mínimo de 70%.
// Baseadas nas apresentações de cada treinamento. O gabarito (c = índice da alternativa certa) fica só no servidor.
const A = (titulo, perguntas) => ({ titulo, minimo: 70, perguntas });
const TRPROVAS = {
  // CCC · Cultura, Calibração e Consistência
  c1: A('Avaliação CCC', [
    { q: 'O que significa CCC na abordagem de segurança da JDE?', o: ['Cuidado, Controle e Comunicação', 'Cultura, Calibração e Consistência', 'Capacete, Cinto e Calçado', 'Conferir, Corrigir e Confirmar'], c: 1 },
    { q: 'Segundo o estudo apresentado, a maioria dos acidentes (85% a 95%) tem como causa:', o: ['Falhas inesperadas de equipamentos', 'O comportamento de outras pessoas', 'As próprias ações da pessoa', 'Eventos da natureza'], c: 2 },
    { q: 'O que é calibração?', o: ['Regular máquinas antes de operar', 'Alinhar expectativas, ações, planos e objetivos para a segurança, todos sabendo o que fazer, como fazer e o que não fazer', 'Medir o desempenho de cada área no fim do mês', 'Conferir se os EPIs estão dentro da validade'], c: 1 },
    { q: 'Como podemos ficar calibrados?', o: ['Recebendo treinamentos, conhecimentos e instruções e seguindo as determinações das ferramentas', 'Fazendo do nosso jeito, pela experiência', 'Esperando o supervisor mandar', 'Copiando o que o colega mais antigo faz'], c: 0 },
    { q: 'O que é consistência?', o: ['Fazer a atividade sempre o mais rápido possível', 'Agir com segurança só quando há fiscalização', 'Não permitir desvios e não ser conivente com comportamentos inseguros', 'Repetir o mesmo treinamento todo mês'], c: 2 },
    { q: 'Você viu um colega fazendo algo inseguro e não fez nada. Segundo o treinamento:', o: ['Não tem responsabilidade, pois não foi você', 'Você também é responsável pelas consequências', 'Só o supervisor é responsável', 'É melhor não se envolver'], c: 1 },
    { q: 'Qual das opções NÃO é uma das 3 maiores causas de acidentes citadas no estudo da JDE?', o: ['Tentativa inadequada de economizar tempo (pressa)', 'Falha na identificação ou avaliação de risco', 'Identificação inadequada de perigos', 'Uso correto dos EPIs'], c: 3 },
    { q: 'O que o treinamento espera de você ao ver um desvio de segurança?', o: ['Ignorar, para não causar conflito', 'Dar um feedback ou registrar um BOS', 'Esperar o acidente acontecer', 'Contar só depois do turno'], c: 1 },
    { q: 'O que significa "Você é o modelo de segurança o tempo todo"?', o: ['Seus colegas observam o que você diz e faz, e isso determina o nível de SHE', 'Você só precisa se cuidar quando o gestor está por perto', 'Apenas líderes precisam dar o exemplo', 'Só vale dentro da fábrica, nunca fora dela'], c: 0 },
    { q: 'Se você tomar conhecimento de descumprimento da política de segurança, deve:', o: ['Guardar para si', 'Comunicar imediatamente ao seu gestor, a um diretor ou aos canais de Compliance', 'Comentar apenas com colegas', 'Esperar a próxima auditoria'], c: 1 }
  ]),
  // BOS · Observação Comportamental de Segurança
  c2: A('Avaliação BOS', [
    { q: 'O que é o BOS?', o: ['Uma ferramenta para identificar e eliminar comportamentos inseguros e reconhecer práticas seguras', 'Um tipo de EPI', 'Uma permissão de trabalho', 'Um relatório mensal de produção'], c: 0 },
    { q: 'Quais são as etapas do BOS?', o: ['Observação, conversa e feedback, registro', 'Bloqueio, etiquetagem e teste', 'Planejar, executar e encerrar', 'Reportar, punir e arquivar'], c: 0 },
    { q: 'Quem faz o BOS?', o: ['Somente o técnico de segurança', 'Somente o gerente da planta', 'Associados JDE e terceiros fixos', 'Apenas visitantes'], c: 2 },
    { q: 'O BOS é para quem?', o: ['Somente associados JDE', 'Todos os associados JDE, terceiros fixos, temporários e visitantes', 'Apenas a equipe de SHE', 'Somente quem trabalha em altura'], c: 1 },
    { q: 'Onde o BOS é registrado?', o: ['Em um caderno pessoal', 'Por mensagem no celular de um colega', 'No sistema DMOS (aplicativo)', 'Não precisa ser registrado'], c: 2 },
    { q: 'Quais habilidades são necessárias durante o BOS?', o: ['Observar, ouvir e comunicar de maneira respeitosa', 'Apenas observar de longe', 'Dar ordens e cobrar rápido', 'Anotar e sair sem conversar'], c: 0 },
    { q: 'Como deve ser a conversa com a pessoa observada?', o: ['De adulto para adulto, respeitosa, com perguntas abertas e sem arrogância', 'Em tom de autoridade, apontando o erro', 'Só com perguntas de sim ou não', 'Em público, para que todos aprendam'], c: 0 },
    { q: 'Como é bom iniciar a conversa do BOS?', o: ['Com uma crítica direta', 'Apresentando-se, explicando o que está fazendo e, se possível, com uma observação positiva', 'Com uma advertência por escrito', 'Sem se apresentar, para não interromper'], c: 1 },
    { q: 'A pessoa observada não encontrou os riscos da tarefa. O que fazer?', o: ['Deixar passar', 'Dar o feedback diretamente, explicando os riscos', 'Aplicar uma sanção na hora', 'Parar de conversar'], c: 1 },
    { q: 'Se a solução do problema estiver fora do círculo de influência da pessoa, deve-se:', o: ['Esquecer o assunto', 'Levar o problema ao supervisor imediato', 'Resolver por conta própria sem avisar', 'Esperar a próxima observação'], c: 1 }
  ]),
  // EPI
  c3: A('Avaliação EPI', [
    { q: 'O que é EPI?', o: ['Equipamento de Proteção Individual, de uso individual, destinado à proteção contra riscos à segurança e à saúde no trabalho', 'Equipamento de Produção Industrial', 'Estudo de Perigos e Impactos', 'Etiqueta de Procedimento Interno'], c: 0 },
    { q: 'Quando o EPI passa a ser a medida de proteção?', o: ['Sempre, antes de qualquer outra medida', 'Quando não é possível eliminar, reduzir ou substituir o risco, nem aplicar controles de engenharia e administrativos', 'Só quando o gestor mandar', 'Apenas em atividades externas'], c: 1 },
    { q: 'O EPI é considerado:', o: ['A primeira barreira contra o risco', 'Opcional, quando o risco é baixo', 'A última barreira que protege contra o risco', 'Um substituto das regras de segurança'], c: 2 },
    { q: 'O que o EPI precisa ter para poder ser vendido e utilizado?', o: ['Cor padronizada', 'Certificado de Aprovação (CA)', 'Logotipo da empresa', 'Embalagem lacrada'], c: 1 },
    { q: 'Cabe ao empregado quanto ao EPI:', o: ['Usar apenas para a finalidade a que se destina, guardar e conservar, e comunicar qualquer alteração que o torne impróprio', 'Emprestar a colegas quando não estiver usando', 'Usar o de outra atividade se parecer parecido', 'Descartar sozinho o EPI danificado, sem avisar'], c: 0 },
    { q: 'O que confirma que você recebeu seus EPIs?', o: ['Uma conversa com o gestor', 'A ficha de EPI registrada e assinada por você', 'Uma mensagem de texto', 'Nada, a entrega é automática'], c: 1 },
    { q: 'Qual EPI protege contra queda de diferentes níveis (trabalho em altura)?', o: ['Boné de segurança', 'Cinto de segurança com talabarte e capacete', 'Luva de proteção', 'Óculos de segurança'], c: 1 },
    { q: 'Sobre a proteção auditiva, é correto afirmar:', o: ['Pode ser plug intra-auricular ou concha, e a perda auditiva por mau uso pode ser definitiva', 'A perda de audição sempre se recupera', 'Só é necessária em ambientes silenciosos', 'Qualquer fone de ouvido serve'], c: 0 },
    { q: 'Para proteção respiratória contra poeiras e agentes químicos, usa-se:', o: ['Luvas de proteção', 'Máscaras faciais ou semifaciais, com filtro ou cartucho quando necessário', 'Capacete', 'Protetor auricular'], c: 1 },
    { q: 'A luva de proteção ajuda a evitar principalmente:', o: ['Perda de audição', 'Cortes, perfurações e queimaduras químicas', 'Quedas de altura', 'Ofuscamento da visão'], c: 1 }
  ]),
  // PAE · Plano de Atendimento a Emergência
  c4: A('Avaliação PAE', [
    { q: 'O que é o PAE?', o: ['Um plano com diretrizes, estratégias e procedimentos a adotar em acidentes e situações de emergência', 'Um programa de ginástica laboral', 'Um registro de ponto', 'Uma permissão de trabalho'], c: 0 },
    { q: 'Qual destes é um cenário de emergência previsto no PAE?', o: ['Troca de turno', 'Incêndio e/ou explosão', 'Inventário de estoque', 'Reunião de equipe'], c: 1 },
    { q: 'Quem pode e deve disparar o acionador de alarme ao identificar uma emergência?', o: ['Somente os brigadistas', 'Somente o coordenador de SHE', 'Qualquer pessoa: associado, terceiro ou visitante', 'Somente quem foi treinado em primeiros socorros'], c: 2 },
    { q: 'Como se usa o acionador manual de alarme?', o: ['Puxando a alavanca para cima', 'Empurrando (pressionando) e abaixando', 'Girando o botão', 'Quebrando o vidro com a mão'], c: 1 },
    { q: 'Em uma evacuação geral, o que se deve fazer?', o: ['Voltar para buscar pertences esquecidos', 'Manter a calma, pegar só os bens pessoais que estiverem próximos e seguir as orientações da brigada', 'Correr para o estacionamento', 'Aguardar no local até o fim da emergência'], c: 1 },
    { q: 'Durante a evacuação, quem tem a autoridade máxima sobre a organização e as ações?', o: ['A Brigada', 'O gerente de cada área', 'O visitante mais antigo', 'A portaria'], c: 0 },
    { q: 'Onde as pessoas que estão dentro do galpão fabril devem se reunir na evacuação?', o: ['Na entrada/saída do galpão (ponto de encontro)', 'Dentro do almoxarifado', 'No refeitório', 'Na própria linha de produção'], c: 0 },
    { q: 'Qual é o telefone do SAMU?', o: ['190', '192', '193', '199'], c: 1 },
    { q: 'Qual é o telefone do Corpo de Bombeiros?', o: ['190', '192', '193', '180'], c: 2 }
  ]),
  // LAIA · Levantamento de Aspectos e Impactos Ambientais
  c5: A('Avaliação LAIA', [
    { q: 'O que é aspecto ambiental?', o: ['Elemento das atividades, produtos ou serviços de uma organização que interage ou pode interagir com o meio ambiente', 'Qualquer modificação do meio ambiente', 'Uma lei ambiental', 'Um tipo de licença'], c: 0 },
    { q: 'O que é impacto ambiental?', o: ['A atividade que gera o resíduo', 'Qualquer modificação no meio ambiente, adversa ou benéfica, resultante dos aspectos ambientais', 'Uma multa ambiental', 'O local onde a atividade acontece'], c: 1 },
    { q: 'O consumo de água é um(a):', o: ['Aspecto ambiental, que pode causar redução da disponibilidade de recursos naturais', 'Impacto ambiental, que causa o consumo de energia', 'Residuo perigoso', 'Equipamento de controle'], c: 0 },
    { q: 'A emissão de ruído pode causar qual impacto?', o: ['Alteração da qualidade da água', 'Perturbação do conforto da comunidade', 'Proliferação de pragas', 'Redução do consumo de madeira'], c: 1 },
    { q: 'Qual norma estabelece os requisitos do Sistema de Gestão Ambiental (SGA)?', o: ['ISO 9001', 'ISO 14001:2015', 'NR-35', 'ISO 45001'], c: 1 },
    { q: 'Segundo a apresentação, o desenvolvimento sustentável é aquele que:', o: ['Atende às necessidades da geração atual sem comprometer a capacidade das futuras gerações', 'Prioriza apenas o lucro', 'Evita qualquer uso de recursos naturais', 'Só considera o meio ambiente'], c: 0 },
    { q: 'Para os aspectos e impactos significativos, a aplicação dos controles (prevenção, monitoramento e mitigação) é:', o: ['Opcional', 'Obrigatória, a fim de minimizar o risco', 'Feita só uma vez por ano', 'Responsabilidade apenas dos terceiros'], c: 1 },
    { q: 'Onde o LAIA pode ser encontrado?', o: ['Só em papel, no escritório do gerente', 'Na versão física, fixada nas paredes das áreas, e na versão digital, publicada no Qualis', 'Somente na portaria', 'Apenas por e-mail, sob pedido'], c: 1 }
  ]),
  // Gestão de Resíduos
  c6: A('Avaliação Gestão de Resíduos', [
    { q: 'A Política Nacional de Resíduos Sólidos (Lei nº 12.305/2010) tem como objetivo principal:', o: ['O gerenciamento dos resíduos sólidos no Brasil', 'Proibir o consumo de plástico', 'Cobrar taxa de lixo', 'Fechar todos os aterros'], c: 0 },
    { q: 'Quais são os três "R" da gestão de resíduos?', o: ['Reduzir, Reutilizar e Reciclar', 'Recolher, Remover e Reciclar', 'Reciclar, Repor e Recuperar', 'Reduzir, Rejeitar e Reportar'], c: 0 },
    { q: 'Na coleta seletiva, o plástico vai para a lixeira de qual cor?', o: ['Azul', 'Vermelha', 'Amarela', 'Marrom'], c: 1 },
    { q: 'Na coleta seletiva, o papel e o papelão vão para a lixeira de qual cor?', o: ['Azul', 'Vermelha', 'Laranja', 'Cinza'], c: 0 },
    { q: 'O resíduo orgânico vai para a lixeira marrom e tem como destinação final:', o: ['Aterro', 'Compostagem', 'Reciclagem', 'Coprocessamento'], c: 1 },
    { q: 'Resíduos perigosos e embalagens contaminadas vão para a lixeira de qual cor?', o: ['Azul', 'Verde', 'Laranja', 'Amarela'], c: 2 },
    { q: 'Qual destas NÃO é uma disposição final ambientalmente adequada?', o: ['Reutilização', 'Compostagem', 'Lixão a céu aberto', 'Reciclagem'], c: 2 },
    { q: 'O que significa o objetivo "Triplo Zero" (Fábrica Verde)?', o: ['Zero resíduo, zero aterro e zero carbono', 'Zero custo, zero atraso e zero erro', 'Zero acidente, zero doença e zero multa', 'Zero papel, zero plástico e zero vidro'], c: 0 }
  ]),
  // Reporte de Incidentes e Política de Consequências
  c7: A('Avaliação Reporte de Incidentes', [
    { q: 'Em quanto tempo uma ocorrência (a partir de quase acidente) deve ser reportada ao setor de saúde e segurança?', o: ['Imediatamente, em até no máximo 24 horas', 'Em até 30 dias', 'Só no fim do mês', 'Apenas se houver lesão'], c: 0 },
    { q: 'Qual é a classificação mais grave entre os incidentes de saúde e segurança?', o: ['Primeiros socorros', 'Quase acidente', 'Acidente com afastamento (LTI)', 'Condição insegura'], c: 2 },
    { q: 'Um quase acidente (ninguém se machucou, mas poderia) deve ser:', o: ['Ignorado, pois não houve lesão', 'Reportado ao setor de saúde e segurança', 'Resolvido só entre os colegas', 'Reportado apenas se o gestor pedir'], c: 1 },
    { q: 'Um derramamento de borra de café em vala foi classificado como incidente ambiental:', o: ['Severo', 'Menor', 'De afastamento', 'De primeiros socorros'], c: 1 },
    { q: 'Qual é o objetivo da Política de Consequências?', o: ['Punir os associados o mais rápido possível', 'Gerenciar as sanções com uma abordagem educativa, reforçando as práticas seguras e corrigindo comportamentos de risco', 'Demitir quem se acidenta', 'Premiar todos os associados'], c: 1 },
    { q: 'A Política de Consequências vale para:', o: ['Apenas operadores', 'Apenas terceiros', '100% dos associados, independente do cargo', 'Somente a liderança'], c: 2 },
    { q: 'Quem compõe o comitê que faz a análise de tomada de decisão?', o: ['RH, SHE, coordenador direto e gerente de planta', 'Apenas o RH', 'Somente o colega de trabalho', 'Apenas o gerente da planta'], c: 0 },
    { q: 'Quem aplica a medida definida pelo comitê?', o: ['O superior direto', 'O colega mais próximo', 'A portaria', 'O terceiro envolvido'], c: 0 },
    { q: 'O que são violações, segundo a análise de tomada de decisão?', o: ['Falhas de atenção e memória, sem intenção', 'Comportamentos deliberados, desvios de procedimentos, normas ou regras definidas', 'Erros por cansaço', 'Acidentes causados por falha de equipamento'], c: 1 }
  ]),
  // Manuseio de Produtos Químicos
  c8: A('Avaliação Manuseio de Produtos Químicos', [
    { q: 'O que deve acontecer antes de um produto químico entrar na fábrica?', o: ['Nada, pode entrar direto', 'Passar por aprovação (Meio Ambiente, Segurança, Qualidade Assegurada e Saúde)', 'Ser testado pelo operador', 'Ser guardado na portaria'], c: 1 },
    { q: 'Se o produto químico solicitado não for aprovado:', o: ['Ele entra mesmo assim', 'O solicitante é notificado e o produto é substituído por outro', 'Ele é guardado sem identificação', 'O solicitante usa por conta própria'], c: 1 },
    { q: 'O que é a FDS?', o: ['Ficha de Dados de Segurança, com informações sobre proteção, segurança, saúde e meio ambiente do produto', 'Folha de Dados de Estoque', 'Fiscalização Diária de Segurança', 'Formulário de Descarte Seguro'], c: 0 },
    { q: 'O que você deve fazer antes de usar um produto químico?', o: ['Consultar a FDS para entender as condições de uso e os EPIs necessários', 'Cheirar para identificar o produto', 'Misturar com outro produto para testar', 'Usar sem EPI, se for rápido'], c: 0 },
    { q: 'Você percebeu que a FDS de um produto não está disponível no local. O que fazer?', o: ['Ignorar', 'Reportar a ausência por meio das Etiquetas de Segurança', 'Usar o produto assim mesmo', 'Pegar a FDS de um produto parecido'], c: 1 },
    { q: 'Onde os produtos químicos devem ser armazenados?', o: ['No refeitório', 'Na sala de inflamáveis (saneantes ficam na sala de produtos de limpeza)', 'Em qualquer prateleira livre', 'Dentro do veículo'], c: 1 },
    { q: 'Sobre embalagens de produtos químicos:', o: ['Podem ser reutilizadas para outros fins', 'Não se deve reutilizar a embalagem de qualquer produto químico', 'Podem virar copo', 'Podem ser deixadas sem rótulo'], c: 1 },
    { q: 'Se for preciso fracionar ou diluir um produto, a embalagem deve:', o: ['Ficar sem identificação', 'Ser identificada de acordo com o rótulo da embalagem original', 'Ter só o nome escrito à mão, sem mais informações', 'Ser guardada fora da sala de inflamáveis'], c: 1 },
    { q: 'Como deve ser feita a limpeza da sala de inflamáveis?', o: ['Lavando o piso com água', 'Com perfex úmido, descartando os materiais usados no coletor de resíduo perigoso', 'Com mangueira', 'Não é preciso limpar'], c: 1 },
    { q: 'Segundo o treinamento, as substâncias químicas de baixa toxicidade:', o: ['Não causam nenhum dano', 'Também são danosas ao meio ambiente', 'Podem ser descartadas na pia', 'Dispensam rótulo'], c: 1 }
  ]),
  // PTW · Permissão de Trabalho (versão 2026)
  c9: A('Avaliação PTW', [
    { q: 'Para que serve a Permissão de Trabalho (PTW)?', o: ['Para evitar acidentes e lesões, garantindo que os riscos de atividades perigosas sejam controlados', 'Para registrar o horário de entrada e saída', 'Para solicitar férias', 'Para autorizar compras'], c: 0 },
    { q: 'Sem nenhuma exceção, a PTW só pode ser emitida:', o: ['Depois da prévia emissão da WLMRA', 'Depois de terminar a atividade', 'Somente à noite', 'Sem nenhum outro documento'], c: 0 },
    { q: 'Quantas pessoas distintas são necessárias para liberar a atividade na PTW?', o: ['Uma', 'Duas', 'Três: solicitante, responsável da área e titular/executante responsável', 'Cinco'], c: 2 },
    { q: 'A PTW possui três vias. Quais são?', o: ['Branca (fica na atividade), amarela (responsável da área, nos quadros de PTW) e rosa (com o solicitante)', 'Azul, verde e vermelha, todas na portaria', 'Apenas a branca, com o gerente', 'Branca, amarela e preta, todas com o titular'], c: 0 },
    { q: 'Quem é o Titular da permissão?', o: ['Quem aceita a permissão em nome de todos os usuários (executante responsável)', 'O visitante da área', 'O brigadista', 'O motorista do caminhão'], c: 0 },
    { q: 'Quem libera o Trabalho a Quente?', o: ['Um brigadista, que preenche o checklist no verso da PTW', 'Qualquer executante', 'O almoxarife', 'Ninguém, não precisa de liberação'], c: 0 },
    { q: 'Condição mínima para trabalho em altura:', o: ['Trabalhador habilitado na NR-35, cinto paraquedista com 2 talabartes, ponto de ancoragem firme e capacete com jugular', 'Apenas capacete', 'Apenas experiência na atividade', 'Luvas e óculos'], c: 0 },
    { q: 'Em trabalho em altura, quantas pessoas devem estar na atividade?', o: ['Duas: o executante e um acompanhante', 'Apenas uma', 'Quatro', 'Nenhuma, basta avisar o supervisor'], c: 0 },
    { q: 'Sobre a renovação da PTW:', o: ['Pode ser renovada por 7 dias, mas não para Trabalho a Quente e Espaço Confinado, que exigem nova permissão', 'Pode ser renovada sem limite, inclusive para Trabalho a Quente', 'Nunca pode ser renovada', 'Pode ser renovada por 1 ano'], c: 0 },
    { q: 'Em atividades com terceiros temporários, o BOS no verso da PTW deve ser feito:', o: ['Uma vez por dia', 'Uma vez por mês', 'Somente no início do contrato', 'Não precisa ser feito'], c: 0 }
  ]),
  // WLMRA · Avaliação de Risco de Último Minuto por Escrito
  c10: A('Avaliação WLMRA', [
    { q: 'O que significa WLMRA?', o: ['Avaliação de Risco de Último Minuto por Escrito (Written Last Minute Risk Assessment)', 'Lista de Materiais e Riscos da Área', 'Autorização de Trabalho em Altura', 'Plano de Resgate de Emergência'], c: 0 },
    { q: 'Em qual situação a WLMRA é necessária?', o: ['Em atividades não rotineiras, sem Instrução de Trabalho, ou de alto risco', 'Somente em atividades administrativas', 'Apenas em visitas de clientes', 'Somente à noite'], c: 0 },
    { q: 'Uma atividade é considerada não rotineira quando é executada:', o: ['Menos do que 4 vezes por ano', 'Todos os dias', 'Mais de 20 vezes por ano', 'Somente por terceiros'], c: 0 },
    { q: 'Quantas pessoas distintas são necessárias para a liberação da atividade na WLMRA?', o: ['Uma', 'Duas', 'Três: solicitante, responsável da área e titular/executante responsável', 'Quatro'], c: 2 },
    { q: 'As funções de solicitante, responsável da área e titular podem ser exercidas pela mesma pessoa?', o: ['Sim, para ganhar tempo', 'Não, é obrigatório que sejam pessoas diferentes', 'Sim, em atividades rápidas', 'Sim, no terceiro turno'], c: 1 },
    { q: 'A WLMRA possui duas vias. Como elas são usadas?', o: ['A branca permanece na atividade e a amarela fica com o responsável da área, afixada nos quadros de PTW', 'As duas ficam guardadas na gaveta', 'A branca vai para a portaria e a amarela para o RH', 'Só existe uma via'], c: 0 },
    { q: 'Qual é a validade da WLMRA?', o: ['No dia da liberação, até o final do dia', 'Uma semana', 'Um mês', 'Um ano'], c: 0 },
    { q: 'Quando a WLMRA deve ser realizada?', o: ['Antes do início das atividades, e uma nova se as condições de trabalho mudarem', 'Depois de terminar a atividade', 'Só uma vez por mês', 'Apenas se der algum problema'], c: 0 },
    { q: 'Você respondeu "SIM" para uma das perguntas impeditivas da WLMRA. O que fazer?', o: ['Iniciar a atividade com cuidado', 'Não iniciar a atividade até que o risco seja eliminado ou controlado', 'Pedir para o colega assinar', 'Ignorar a pergunta'], c: 1 },
    { q: 'Onde devem ser declaradas as ferramentas elétricas portáteis e extensões usadas na atividade?', o: ['No verso da WLMRA', 'Em uma planilha da portaria', 'Não precisam ser declaradas', 'Em um e-mail ao final do dia'], c: 0 }
  ]),
  // LOTOTO · Bloqueio, Etiquetagem e Teste
  c11: A('Avaliação LOTOTO', [
    { q: 'O que significa LOTOTO?', o: ['Lock Out (bloqueio), Tag Out (etiquetagem) e Try Out (teste)', 'Limpar, organizar, testar e operar', 'Liberar, ocupar, trabalhar e orientar', 'Lista de ocorrências do turno'], c: 0 },
    { q: 'Por que é necessário realizar o LOTOTO?', o: ['Para trabalhar em ambiente seguro, controlando os perigos de energia: equipamentos bloqueados, etiquetados e testados antes das intervenções', 'Para aumentar a produção da máquina', 'Para economizar energia', 'Apenas para cumprir uma formalidade interna'], c: 0 },
    { q: 'O LOTOTO previne principalmente:', o: ['Start-up ou movimento não intencional da máquina e descarga não intencional de energia perigosa', 'Falta de matéria-prima', 'Atrasos na entrega', 'Ruído no ambiente'], c: 0 },
    { q: 'Quais são os principais dispositivos de bloqueio?', o: ['Cadeados e bloqueios auxiliares', 'Fita adesiva e cordas', 'Apenas cartazes', 'Botões de emergência'], c: 0 },
    { q: 'O que é desenergização?', o: ['Desconectar e isolar um sistema de uma fonte de energia, para prevenir a descarga dessa energia', 'Desligar as luzes da área', 'Reduzir a velocidade da máquina', 'Trocar peças desgastadas'], c: 0 },
    { q: 'O que é o Mapa de LOTOTO?', o: ['Um mapa com todas as fontes de energia e seus respectivos pontos de bloqueio', 'Um mapa de rotas de evacuação', 'Um mapa de estoque', 'Uma lista de funcionários'], c: 0 },
    { q: 'Na etiquetagem (Tag Out), a etiqueta deve conter:', o: ['O nome da pessoa autorizada que afixou a etiqueta e bloqueou o sistema, e seu contato', 'Apenas a data de fabricação', 'O nome do gerente da planta', 'Nenhuma informação'], c: 0 },
    { q: 'O que fazer no teste (Try Out)?', o: ['Após bloquear e etiquetar, reiniciar o equipamento e verificar se não há energia residual, garantindo que não haja riscos para as pessoas ao redor', 'Pular essa etapa quando há pressa', 'Remover o cadeado para ver se funciona', 'Pedir a um colega que fique perto da máquina'], c: 0 },
    { q: 'O que caracteriza o Modo 1 do LOTOTO?', o: ['Trabalhar com o corpo entre a máquina e a proteção, de forma que o corpo impede o reinício da máquina', 'Trabalhar totalmente fora da máquina', 'Intervenção sem nenhum bloqueio', 'Qualquer atividade, a critério do operador'], c: 0 },
    { q: 'O Modo 4 (intervenção sem bloqueio total das energias) é permitido:', o: ['Somente para manutentores, com o preenchimento de JUMP, WLMRA e PTW', 'Para qualquer operador', 'Sem nenhum documento', 'Somente para visitantes'], c: 0 }
  ])
};
module.exports = { TRPROVAS };
