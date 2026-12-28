const app = document.querySelector("#app");

const modes = [
  { name: "Bíblia Toda", value: "ALL", testament: "AMBOS" },
  { name: "Antigo Testamento", value: "AT", testament: "AT" },
  { name: "Novo Testamento", value: "NT", testament: "NT" },
  { name: "Pentateuco", value: "PENTATEUCH", testament: "AT", books: ["Gênesis","Êxodo","Levítico","Números","Deuteronômio"], hintCharacter: { name:"Asenate", icon:"👩" } },
  { name: "Livros Históricos", value: "HISTORY", testament: "AT", books: ["Josué","Juízes","Rute","1 Samuel","2 Samuel","1 Reis","2 Reis","1 Crônicas","2 Crônicas","Esdras","Neemias","Ester"], hintCharacter: { name:"Golias", icon:"🧔" } },
  { name: "Livros Poéticos", value: "POETRY", testament: "AT", books: ["Jó","Salmos","Provérbios","Eclesiastes","Cantares"], hintCharacter: { name:"Bildade", icon:"👴" } },
  { name: "Profetas Maiores", value: "MAJOR", testament: "AT", books: ["Isaías","Jeremias","Lamentações","Ezequiel","Daniel"], hintCharacter: { name:"Belsazar", icon:"👨" } },
  { name: "Profetas Menores", value: "MINOR", testament: "AT", books: ["Oseias","Joel","Amós","Obadias","Jonas","Miqueias","Naum","Habacuque","Sofonias","Ageu","Zacarias","Malaquias"], hintCharacter: { name:"Habacuque", icon:"👳" } },
  { name: "Evangelhos e Atos", value: "GOSPEL_ACTS", testament: "NT", books: ["Mateus","Marcos","Lucas","João","Atos"], hintCharacter: { name:"Zaqueu", icon:"👨‍🦱" } },
  { name: "Cartas Paulinas", value: "PAULINE", testament: "NT", books: ["Romanos","1 Coríntios","2 Coríntios","Gálatas","Efésios","Filipenses","Colossenses","1 Tessalonicenses","2 Tessalonicenses","1 Timóteo","2 Timóteo","Tito","Filemom"], hintCharacter: { name:"Filemom", icon:"👨‍🦳" } },
  { name: "Cartas Gerais", value: "GENERAL", testament: "NT", books: ["Hebreus","Tiago","1 Pedro","2 Pedro","1 João","2 João","3 João","Judas"], hintCharacter: { name:"Diótrefes", icon:"👨‍🦲" } },
  { name: "Apocalipse", value: "REVELATION", testament: "NT", books: ["Apocalipse"], hintCharacter: { name:"Antipas", icon:"🧑" } }
];
const questionBankFiles = [
  "secao-1-pentateuco.json",
  "secao-2-livros-historicos.json",
  "secao-3-livros-poeticos.json",
  "secao-4-profetas-maiores.json",
  "secao-5-profetas-menores.json",
  "secao-6-evangelhos-e-atos.json",
  "secao-7-cartas-paulinas.json",
  "secao-8-cartas-gerais.json",
  "secao-9-apocalipse.json"
];
const questionSectionModes = [
  "PENTATEUCH","HISTORY","POETRY","MAJOR","MINOR",
  "GOSPEL_ACTS","PAULINE","GENERAL","REVELATION"
];
const questionBookAliases = {
  "Atos dos Apóstolos":"Atos",
  "Cantares de Salomão":"Cantares",
  "Lamentações de Jeremias":"Lamentações"
};
const loadedQuestionSections = new Map();
const questionSectionLoads = new Map();

const defaultDistrictUnits = {
  church: "Uniaene",
  district: "Capoeiruçu",
  field: "Associação Bahia Sul",
  union: "União Leste Brasileira"
};
const accountOrganizationHierarchy = [];
const defaultAccount = {
  name:"Jogador Padrão",
  username:"jogador",
  birth:"2000-01-01",
  sex:"male",
  email:"jogador@meufarol.local",
  password:"1234",
  organizations:null
};
// A marca vem do servidor (talent_state) e só muda a interface; os privilégios são verificados no banco.
function isMasterAccount(account) {
  return account?.master === true;
}
window.isMasterAccount = isMasterAccount;

const usernameRegistryKey = "biblia_registered_usernames";
const demoRankingUsers = [
  { username:"daniel_r", avatar:"D", score:98, church:"Uniaene", district:"Capoeiruçu", field:"Associação Bahia Sul", union:"União Leste Brasileira" },
  { username:"ester.m", avatar:"E", score:95, church:"Uniaene", district:"Capoeiruçu", field:"Associação Bahia Sul", union:"União Leste Brasileira" },
  { username:"samuel_7", avatar:"S", score:89, church:"Igreja Esperança", district:"Capoeiruçu", field:"Associação Bahia Sul", union:"União Leste Brasileira" },
  { username:"raquel_s", avatar:"R", score:87, church:"Uniaene", district:"Capoeiruçu", field:"Associação Bahia Sul", union:"União Leste Brasileira" },
  { username:"lia_oliveira", avatar:"L", score:84, church:"Igreja Betel", district:"Capoeiruçu", field:"Associação Bahia Sul", union:"União Leste Brasileira" },
  { username:"paulo.n", avatar:"P", score:79, church:"Igreja Esperança", district:"Capoeiruçu", field:"Associação Bahia Sul", union:"União Leste Brasileira" },
  { username:"ana_clara", avatar:"A", score:76, church:"Uniaene", district:"Capoeiruçu", field:"Associação Bahia Sul", union:"União Leste Brasileira" },
  { username:"marcos_v", avatar:"M", score:74, church:"Igreja Vida", district:"Vitória", field:"Associação Bahia Sul", union:"União Leste Brasileira" },
  { username:"joana_l", avatar:"J", score:71, church:"Igreja Central", district:"Salvador", field:"Associação Bahia Sul", union:"União Leste Brasileira" },
  { username:"lucas_p", avatar:"L", score:68, church:"Igreja Betel", district:"Capoeiruçu", field:"Associação Bahia Sul", union:"União Leste Brasileira" }
];

const prizes = [1,2,3,4,5,7,9,11,13,15,19,23,27,31,35,43];
const characterCustomizationCost = 20;
const questionLevelCounts = [5, 5, 5, 1];
const questionLevelNames = ["FÁCIL", "MODERADO", "DIFÍCIL", "SALOMÃO"];
const levelAnnouncements = {
  0:{ title:"Vamos à primeira rodada de perguntas", detail:"Cada acerto vale 1 talento.", audio:1 },
  5:{ title:"Vamos para o segundo nível de perguntas", detail:"Cada acerto vale 2 talentos.", audio:2 },
  10:{ title:"Vamos para o nível de perguntas difíceis", detail:"Cada acerto vale 4 talentos.", audio:3 },
  15:{ title:"Vamos agora para a pergunta final", detail:"Se acertar, você ganha o jogo!", audio:4 }
};

// Pesos para eliminar 0, 1, 2 ou 3 alternativas, por nível da pergunta.
const eliminationWeights = [
  [0, 75, 20, 5],
  [30, 50, 17, 3],
  [36, 50, 12, 2],
  [40, 50, 9, 1]
];

let questions = [
  q("Quem construiu uma arca por ordem de Deus?", ["Moisés","Abraão","Noé","Josué"], "C", 1, "AT", "Gênesis", "Gênesis 6:13-22", "Deus chamou Noé para construir a arca antes do dilúvio."),
  q("Quem liderou o povo de Israel na travessia do Mar Vermelho?", ["Josué","Moisés","Elias","Davi"], "B", 1, "AT", "Êxodo", "Êxodo 14:21", "Moisés levantou o seu cajado e o mar se abriu."),
  q("Quem nasceu em Belém e se tornou rei de Israel?", ["Salomão","Sansão","Davi","Saul"], "C", 1, "AT", "1 Samuel", "1 Samuel 16:1-13", "Davi foi ungido por Samuel e depois tornou-se rei."),
  q("Qual discípulo negou Jesus três vezes?", ["Tomé","Pedro","João","Mateus"], "B", 1, "NT", "Mateus", "Mateus 26:69-75", "Antes do galo cantar, Pedro negou Jesus três vezes."),
  q("Quem batizou Jesus?", ["Pedro","Paulo","João Batista","João Evangelista"], "C", 1, "NT", "Mateus", "Mateus 3:13-17", "João Batista batizou Jesus no rio Jordão."),
  q("Em qual cidade nasceu Jesus?", ["Nazaré","Jerusalém","Belém","Jericó"], "C", 1, "AMBOS", "Mateus", "Mateus 2:1", "Jesus nasceu em Belém da Judeia."),
  q("Quantos dias Jesus jejuou no deserto?", ["12","30","40","7"], "C", 1, "NT", "Mateus", "Mateus 4:2", "Jesus jejuou quarenta dias e quarenta noites."),
  q("Quem interpretou os sonhos do faraó?", ["Daniel","José","Moisés","Samuel"], "B", 1, "AT", "Gênesis", "Gênesis 41:25-32", "José explicou os sonhos como anúncio de sete anos de fartura e sete de fome."),
  q("Qual profeta foi levado ao céu em uma carruagem de fogo?", ["Eliseu","Isaías","Elias","Jeremias"], "C", 1, "AT", "2 Reis", "2 Reis 2:11", "Elias subiu ao céu em uma carruagem de fogo."),
  q("Quem escreveu a maior parte das cartas aos primeiros cristãos?", ["Paulo","Pedro","Lucas","Tiago"], "A", 1, "NT", "Romanos", "Romanos 1:1", "Paulo escreveu cartas a muitas igrejas e líderes cristãos."),
  q("Qual discípulo ficou conhecido como o 'dúbio'?", ["Bartolomeu","Tomé","Tiago","Pedro"], "B", 1, "NT", "João", "João 20:24-29", "Tomé não acreditou inicialmente na ressurreição até ver Jesus."),
  q("Quem foi lançado na cova dos leões?", ["Daniel","José","Jeremias","Jonas"], "A", 1, "AT", "Daniel", "Daniel 6:16-22", "Daniel foi protegido por Deus na cova dos leões."),
  q("Quem venceu Golias?", ["Samuel","Davi","Saul","Jônatas"], "B", 1, "AT", "1 Samuel", "1 Samuel 17:50", "Davi venceu Golias com uma funda e uma pedra."),
  q("Qual evangelho começa com a genealogia de Jesus?", ["Marcos","Lucas","Mateus","João"], "C", 2, "NT", "Mateus", "Mateus 1:1", "Mateus apresenta a genealogia de Jesus desde Abraão."),
  q("Quem teve seu nome mudado para Israel?", ["Esaú","Jacó","José","Isaac"], "B", 2, "AT", "Gênesis", "Gênesis 32:28", "Jacó recebeu o nome Israel depois de lutar com o anjo."),
  q("Qual líder hebreu ficou preso por sua interpretação de sonhos no Egito?", ["Moisés","Josué","José","Daniel"], "C", 2, "AT", "Gênesis", "Gênesis 39:20", "José foi preso no Egito após ser acusado falsamente."),
  q("Qual profeta chamou fogo do céu no Monte Carmelo?", ["Isaías","Elias","Jeremias","Amós"], "B", 2, "AT", "1 Reis", "1 Reis 18:38", "Deus respondeu à oração de Elias com fogo do céu."),
  q("Quantos discípulos Jesus escolheu?", ["10","12","70","14"], "B", 2, "NT", "Lucas", "Lucas 6:13", "Jesus escolheu doze homens para serem seus apóstolos."),
  q("Quem escreveu o livro de Lamentações?", ["Isaías","Ezequiel","Jeremias","Daniel"], "C", 2, "AT", "Lamentações", "Lamentações 1:1", "A tradição bíblica atribui o livro a Jeremias."),
  q("Qual é o primeiro mandamento citado por Jesus?", ["Não matarás","Amarás o Senhor teu Deus","Não roubarás","Honra teu pai"], "B", 2, "NT", "Mateus", "Mateus 22:37-38", "Jesus chamou de grande mandamento amar a Deus de todo o coração."),
  q("Qual esposa de Abraão deu à luz a Isaque?", ["Rebeca","Sara","Raquel","Miriã"], "B", 2, "AT", "Gênesis", "Gênesis 21:2-3", "Sara deu à luz Isaque na velhice."),
  q("Em qual ilha João escreveu Apocalipse?", ["Chipre","Patmos","Creta","Malta"], "B", 2, "NT", "Apocalipse", "Apocalipse 1:9", "João estava na ilha de Patmos por causa da Palavra de Deus."),
  q("Quem era o principal perseguidor dos cristãos antes da conversão?", ["Pedro","Saulo","Barnabé","Silas"], "B", 2, "NT", "Atos", "Atos 9:1-4", "Saulo perseguiu a igreja antes de encontrar Jesus no caminho de Damasco."),
  q("Qual livro registra a queda das muralhas de Jericó?", ["Juízes","Josué","Jó","Êxodo"], "B", 2, "AT", "Josué", "Josué 6:20", "As muralhas caíram depois que o povo rodeou a cidade por sete dias."),
  q("Quem sucedeu Moisés como líder de Israel?", ["Calebe","Josué","Eleazar","Otniel"], "B", 2, "AT", "Josué", "Josué 1:1-2", "Deus escolheu Josué para suceder Moisés."),
  q("Qual rei escreveu muitos dos Salmos?", ["Saul","Davi","Salomão","Ezequias"], "B", 3, "AT", "Salmos", "Salmos 3:1", "Davi é associado a grande parte dos Salmos."),
  q("Quem foi vendido pelos irmãos e tornou-se governador do Egito?", ["Benjamim","José","Judá","Rúben"], "B", 3, "AT", "Gênesis", "Gênesis 37:28", "José foi vendido pelos irmãos e elevado no Egito."),
  q("Qual profeta casou-se com Gômer como símbolo da infidelidade de Israel?", ["Oseias","Amós","Joel","Jonas"], "A", 3, "AT", "Oseias", "Oseias 1:2", "Deus instruiu Oseias a casar-se com Gômer."),
  q("Qual cidade foi o destino da missão de Jonas?", ["Tiro","Nínive","Damasco","Babilônia"], "B", 3, "AT", "Jonas", "Jonas 1:2", "Deus enviou Jonas para anunciar arrependimento a Nínive."),
  q("Qual era o nome romano da estrada por onde Paulo viajou até Damasco?", ["Via Ápia","Estrada Real","Estrada de Damasco","Via Egnácia"], "C", 3, "NT", "Atos", "Atos 9:2", "Saulo pediu cartas para prender cristãos em Damasco."),
  q("Qual profeta viu um vale cheio de ossos secos?", ["Ezequiel","Jeremias","Isaías","Daniel"], "A", 3, "AT", "Ezequiel", "Ezequiel 37:1-10", "A visão dos ossos secos simbolizou o restabelecimento de Israel."),
  q("Quem foi a primeira pessoa a ver Jesus ressuscitado segundo João?", ["Maria Madalena","Pedro","João","Maria, mãe de Jesus"], "A", 3, "NT", "João", "João 20:14-16", "Maria Madalena viu Jesus após o sepulcro estar vazio."),
  q("Qual rei babilônico viu os três jovens na fornalha?", ["Ciro","Nabucodonosor","Belsazar","Dario"], "B", 3, "AT", "Daniel", "Daniel 3:24-25", "Nabucodonosor viu quatro homens na fornalha."),
  q("Em qual epístola Paulo desenvolve a comparação entre a lei e a fé?", ["Romanos","Efésios","Filemom","Colossenses"], "A", 3, "NT", "Romanos", "Romanos 3:28", "Romanos explica a justificação pela fé."),
  q("Qual livro relata diretamente o retorno dos exilados com Zorobabel?", ["Esdras","Neemias","Ester","Josué"], "A", 3, "AT", "Esdras", "Esdras 2:2", "Esdras registra o retorno do exílio sob Zorobabel."),
  q("Qual dos quatro seres vivos não aparece em Apocalipse 4?", ["Leão","Touro","Homem","Dragão"], "D", 4, "NT", "Apocalipse", "Apocalipse 4:7", "A visão menciona leão, touro, rosto humano e águia."),
  q("Quem foi o sumo sacerdote que deu abrigo a Davi em Nobe?", ["Abiatar","Aimeleque","Eli","Zadoque"], "B", 4, "AT", "1 Samuel", "1 Samuel 21:1", "Aimeleque recebeu Davi em Nobe."),
  q("No cálice da Última Ceia, qual palavra não aparece no texto sinóptico sobre o sangue?", ["Aliança","Pacto","Nova aliança","Perdão"], "D", 4, "NT", "Lucas", "Lucas 22:20", "Lucas fala da nova aliança no sangue de Jesus."),
  q("Qual foi a principal obra de Neemias ao retornar a Jerusalém?", ["Reconstruir o templo","Reconstruir os muros","Reabrir a escola","Criar o sanedrim"], "B", 4, "AT", "Neemias", "Neemias 2:17", "Neemias liderou a reconstrução dos muros."),
  q("Na visão de Daniel 7, qual animal representa o quarto reino?", ["Leão","Urso","Leopardo","Uma besta terrível"], "D", 4, "NT", "Daniel", "Daniel 7:7", "O quarto reino é descrito como uma besta terrível e espantosa."),
  q("Qual discípulo era coletor de impostos antes de seguir Jesus?", ["Bartolomeu","Mateus","Simão","Tadeu"], "B", 4, "NT", "Mateus", "Mateus 9:9", "Mateus era cobrador de impostos antes de ser chamado."),
  q("Quem subiu ao monte Sinai pela segunda vez para receber novas tábuas?", ["Josué","Moisés","Arão","Calebe"], "B", 4, "AT", "Êxodo", "Êxodo 34:1-4", "Moisés recebeu novas tábuas depois da quebra das primeiras."),
  q("Qual profeta menor profetizou contra Edom?", ["Obadias","Miqueias","Ageu","Zacarias"], "A", 4, "AT", "Obadias", "Obadias 1:1", "Obadias anunciou o julgamento contra Edom."),
  q("Qual carta começa com a frase 'Paulo, chamado para ser apóstolo'?", ["Gálatas","Romanos","Efésios","Colossenses"], "B", 4, "NT", "Romanos", "Romanos 1:1", "Romanos apresenta Paulo como apóstolo chamado por Jesus."),
  q("Quantas igrejas recebem mensagens no início de Apocalipse?", ["5","7","12","4"], "B", 4, "NT", "Apocalipse", "Apocalipse 1:11", "João escreve a sete igrejas da Ásia."),
  q("Qual era a cidade natal de Paulo?", ["Antioquia","Tarso","Éfeso","Corinto"], "B", 4, "NT", "Atos", "Atos 22:3", "Paulo declara que nasceu em Tarso da Cilícia."),
  q("Em Levítico, quem morreu queimado por oferecer fogo estranho?", ["Nadabe e Abiú","Coré e Datã","Eli e Hofni","Saul e Jônatas"], "A", 4, "AT", "Levítico", "Levítico 10:1-2", "Nadabe e Abiú ofereceram fogo estranho diante do Senhor."),
  q("Qual livro é escrito como carta geral mas começa com um pedido de perseverança?", ["Tiago","Hebreus","2 Pedro","Judas"], "B", 4, "NT", "Hebreus", "Hebreus 10:23", "Hebreus incentiva a perseverança na fé."),
  q("Qual rei pediu sabedoria a Deus e recebeu mais riqueza e honra?", ["Davi","Salomão","Ezequias","Josias"], "B", 4, "AT", "1 Reis", "1 Reis 3:12-13", "Deus deu a Salomão sabedoria, riqueza e honra."),
  q("Qual livro termina com a promessa de que Jesus voltará?", ["Apocalipse","Judas","Hebreus","1 João"], "A", 4, "NT", "Apocalipse", "Apocalipse 22:20", "Apocalipse encerra com a oração 'Vem, Senhor Jesus'."),
  q("Qual foi o primeiro homem criado por Deus no relato de Gênesis?", ["Adão","Noé","Abraão","Jacó"], "A", 1, "AT", "Gênesis", "Gênesis 2:7", "Deus formou o homem do pó da terra."),
  q("Qual mulher foi criada como companheira do primeiro homem?", ["Sara","Rebeca","Eva","Raquel"], "C", 1, "AT", "Gênesis", "Gênesis 3:20", "Adão deu à sua mulher o nome de Eva."),
  q("Em qual jardim viviam o primeiro homem e a primeira mulher?", ["Getsêmani","Éden","Carmelo","Betânia"], "B", 1, "AT", "Gênesis", "Gênesis 2:8", "Deus colocou o homem no jardim do Éden."),
  q("Quem matou seu irmão Abel?", ["Sete","Caim","Isaque","Esaú"], "B", 1, "AT", "Gênesis", "Gênesis 4:8", "Caim atacou e matou seu irmão Abel."),
  q("Qual sinal apareceu como lembrança da aliança após o dilúvio?", ["Uma estrela","Uma nuvem de fogo","O arco nas nuvens","Uma pomba dourada"], "C", 1, "AT", "Gênesis", "Gênesis 9:13", "O arco nas nuvens foi dado como sinal da aliança."),
  q("Qual era o nome da esposa de Abraão que foi mãe de Isaque?", ["Sara","Lia","Raquel","Zípora"], "A", 1, "AT", "Gênesis", "Gênesis 21:2–3", "Sara deu à luz Isaque a Abraão."),
  q("Qual filho de Abraão e Sara nasceu na velhice deles?", ["Ismael","Isaque","Esaú","José"], "B", 1, "AT", "Gênesis", "Gênesis 21:1–3", "Isaque nasceu de Sara e Abraão na velhice."),
  q("Qual era o nome do irmão gêmeo de Jacó?", ["Esaú","Judá","Benjamim","Arão"], "A", 1, "AT", "Gênesis", "Gênesis 25:24–26", "Esaú e Jacó eram filhos de Isaque e Rebeca."),
  q("Que novo nome Jacó recebeu?", ["Israel","Moisés","Josué","Levi"], "A", 1, "AT", "Gênesis", "Gênesis 32:28", "Jacó recebeu o nome Israel."),
  q("Quem recebeu uma túnica especial de seu pai Jacó?", ["José","Caim","Noé","Arão"], "A", 1, "AT", "Gênesis", "Gênesis 37:3", "Jacó presenteou José com uma túnica especial."),
  q("Quem foi encontrado em um cesto no rio quando era bebê?", ["Samuel","Moisés","Davi","Isaque"], "B", 1, "AT", "Êxodo", "Êxodo 2:3–10", "A filha do faraó encontrou o menino Moisés junto ao rio."),
  q("Quem era o irmão de Moisés e falou ao faraó com ele?", ["Arão","Josué","Calebe","Hur"], "A", 1, "AT", "Êxodo", "Êxodo 4:14–16", "Arão, irmão de Moisés, foi chamado para ajudá-lo a falar."),
  q("De qual país Moisés conduziu os israelitas para fora?", ["Egito","Babilônia","Assíria","Roma"], "A", 1, "AT", "Êxodo", "Êxodo 12:31–42", "Os israelitas saíram do Egito após as pragas."),
  q("Em qual monte Moisés recebeu os mandamentos?", ["Sinai","Carmelo","Sião","Oliveiras"], "A", 1, "AT", "Êxodo", "Êxodo 19:20; 20:1–17", "Deus falou com Moisés no monte Sinai."),
  q("Como era chamado o alimento enviado ao povo no deserto?", ["Maná","Trigo","Mel","Uvas"], "A", 1, "AT", "Êxodo", "Êxodo 16:14–15", "O povo recebeu maná durante a jornada no deserto."),
  q("Qual mar se abriu para a passagem dos israelitas?", ["Mar Vermelho","Mar Morto","Mar da Galileia","Mar Mediterrâneo"], "A", 1, "AT", "Êxodo", "Êxodo 14:21–22", "As águas se dividiram e os israelitas atravessaram em terra seca."),
  q("Que construção o povo fez enquanto Moisés estava no monte?", ["Um bezerro de ouro","Uma arca de madeira","Um templo de pedra","Uma torre de prata"], "A", 1, "AT", "Êxodo", "Êxodo 32:1–4", "O povo fez um bezerro de ouro durante a ausência de Moisés.")
];

questions.push(
  q("Qual era a profissão de Abel?", ["Pastor de ovelhas","Pescador","Oleiro","Carpinteiro"], "A", 2, "AT", "Gênesis", "Gênesis 4:2", "Abel cuidava de ovelhas; Caim cultivava a terra."),
  q("Qual ave voltou à arca com uma folha de oliveira?", ["Corvo","Pomba","Águia","Pardal"], "B", 2, "AT", "Gênesis", "Gênesis 8:11", "A pomba voltou a Noé trazendo uma folha de oliveira."),
  q("Qual sobrinho acompanhou Abrão em sua partida?", ["Ló","Labão","Esaú","Ismael"], "A", 2, "AT", "Gênesis", "Gênesis 12:4–5", "Ló, sobrinho de Abrão, partiu com ele."),
  q("Que nome recebeu o filho de Abraão com Hagar?", ["Ismael","Isaque","Jacó","José"], "A", 2, "AT", "Gênesis", "Gênesis 16:15", "Hagar deu à luz Ismael, filho de Abrão."),
  q("Quem era a esposa de Isaque?", ["Rebeca","Miriã","Sara","Hagar"], "A", 2, "AT", "Gênesis", "Gênesis 24:67", "Isaque recebeu Rebeca como esposa."),
  q("Qual irmão vendeu seu direito de primogenitura a Jacó?", ["Esaú","José","Levi","Judá"], "A", 2, "AT", "Gênesis", "Gênesis 25:29–34", "Esaú trocou seu direito por uma refeição preparada por Jacó."),
  q("Quem era o pai de José e Benjamim?", ["Jacó","Ismael","Abraão","Arão"], "A", 2, "AT", "Gênesis", "Gênesis 35:22–24", "José e Benjamim eram filhos de Jacó e Raquel."),
  q("Em qual país José interpretou os sonhos do faraó?", ["Egito","Canaã","Assíria","Babilônia"], "A", 2, "AT", "Gênesis", "Gênesis 41:14–16", "José interpretou os sonhos diante do faraó no Egito."),
  q("Qual era o nome da irmã de Moisés e Arão?", ["Miriã","Débora","Ester","Noemi"], "A", 2, "AT", "Êxodo", "Êxodo 15:20", "Miriã é identificada como irmã de Arão."),
  q("De que maneira Deus apareceu a Moisés no monte Horebe?", ["Em uma sarça que ardia","Em um arco nas nuvens","Em uma coluna de pedra","Em um poço"], "A", 2, "AT", "Êxodo", "Êxodo 3:1–4", "Moisés viu uma sarça que ardia sem se consumir."),
  q("Quem era o sogro de Moisés que lhe aconselhou a escolher auxiliares?", ["Jetro","Labão","Faraó","Potifar"], "A", 2, "AT", "Êxodo", "Êxodo 18:17–24", "Jetro aconselhou Moisés a compartilhar a responsabilidade de julgar o povo."),
  q("Que construção portátil era usada como lugar de encontro e culto no deserto?", ["Tabernáculo","Torre de Babel","Palácio de Salomão","Muralha de Jericó"], "A", 2, "AT", "Êxodo", "Êxodo 25:8–9", "O tabernáculo foi construído conforme as instruções dadas a Moisés."),
  q("Quem recebeu a missão de suceder Moisés como líder do povo?", ["Josué","Isaque","Arão","José"], "A", 2, "AT", "Deuteronômio", "Deuteronômio 31:7–8", "Moisés encorajou Josué para conduzir o povo."),
  q("Qual era o nome da esposa de Moisés, filha de Jetro?", ["Zípora","Sara","Lia","Rebeca"], "A", 2, "AT", "Êxodo", "Êxodo 2:21", "Moisés casou-se com Zípora, filha de Reuel, também chamado Jetro."),
  q("Quantos espias foram enviados por Moisés para observar Canaã?", ["Doze","Dois","Sete","Quarenta"], "A", 2, "AT", "Números", "Números 13:1–16", "Moisés enviou um homem de cada uma das doze tribos."),
  q("Quem eram os dois espias que encorajaram o povo a entrar na terra?", ["Josué e Calebe","Moisés e Arão","Davi e Jônatas","Elias e Eliseu"], "A", 2, "AT", "Números", "Números 14:6–9", "Josué e Calebe confiaram que o povo poderia entrar na terra."),
  q("Qual personagem recebeu de Deus a promessa de que teria descendentes numerosos?", ["Abrão","Faraó","Potifar","Balaão"], "A", 3, "AT", "Gênesis", "Gênesis 15:5", "Deus convidou Abrão a olhar para as estrelas como imagem de sua descendência."),
  q("Que nome recebeu a cidade onde as línguas foram confundidas?", ["Babel","Betel","Jericó","Hebrom"], "A", 3, "AT", "Gênesis", "Gênesis 11:9", "O nome Babel está ligado ao relato da confusão das línguas."),
  q("Quem acolheu três visitantes perto dos carvalhais de Manre?", ["Abraão","Isaque","Noé","José"], "A", 3, "AT", "Gênesis", "Gênesis 18:1–8", "Abraão recebeu três visitantes e lhes ofereceu alimento."),
  q("Que cidade foi destruída depois que Ló saiu dela?", ["Sodoma","Nínive","Belém","Jericó"], "A", 3, "AT", "Gênesis", "Gênesis 19:15–25", "Ló e sua família foram retirados de Sodoma antes da destruição."),
  q("Qual era o nome da mãe de Jacó e Esaú?", ["Rebeca","Sara","Raquel","Asenate"], "A", 3, "AT", "Gênesis", "Gênesis 25:21–26", "Rebeca era esposa de Isaque e mãe dos gêmeos."),
  q("Como se chamava o pai de Lia e Raquel?", ["Labão","Jetro","Potifar","Faraó"], "A", 3, "AT", "Gênesis", "Gênesis 29:16", "Lia e Raquel eram filhas de Labão."),
  q("Qual filho de Jacó era irmão de José por parte de pai e mãe?", ["Benjamim","Rúben","Levi","Judá"], "A", 3, "AT", "Gênesis", "Gênesis 35:24", "José e Benjamim eram filhos de Raquel e Jacó."),
  q("Quem propôs que José fosse vendido aos ismaelitas?", ["Judá","Benjamim","Faraó","Isaque"], "A", 3, "AT", "Gênesis", "Gênesis 37:26–27", "Judá sugeriu vender José em vez de matá-lo."),
  q("Qual funcionário egípcio comprou José?", ["Potifar","Jetro","Labão","Abimeleque"], "A", 3, "AT", "Gênesis", "Gênesis 39:1", "Potifar, oficial do faraó, comprou José."),
  q("Quantos anos de fartura foram anunciados nos sonhos do faraó?", ["Sete","Doze","Quarenta","Três"], "A", 3, "AT", "Gênesis", "Gênesis 41:29", "José explicou que haveria sete anos de grande fartura."),
  q("Qual irmão de José ficou no Egito enquanto os demais voltavam a Canaã?", ["Simeão","Benjamim","Judá","Rúben"], "A", 3, "AT", "Gênesis", "Gênesis 42:24", "José reteve Simeão enquanto os irmãos retornavam."),
  q("Que objeto foi colocado no saco de Benjamim por ordem de José?", ["Uma taça de prata","Um anel de ouro","Uma espada","Uma pedra preciosa"], "A", 3, "AT", "Gênesis", "Gênesis 44:1–2", "A taça de José foi colocada no saco de Benjamim."),
  q("Qual foi a primeira praga anunciada sobre o Egito?", ["As águas se tornaram sangue","Uma nuvem de gafanhotos","A escuridão por três dias","A morte dos primogênitos"], "A", 3, "AT", "Êxodo", "Êxodo 7:19–20", "As águas foram transformadas em sangue."),
  q("O que os israelitas colocaram nos umbrais de suas portas na primeira Páscoa?", ["Sangue do cordeiro","Azeite","Água do rio","Cinzas"], "A", 3, "AT", "Êxodo", "Êxodo 12:7", "O sangue do animal foi colocado nas laterais e na parte superior das portas."),
  q("Quem sustentou os braços de Moisés junto com Hur na batalha contra Amaleque?", ["Arão","Josué","Jetro","Calebe"], "A", 3, "AT", "Êxodo", "Êxodo 17:12", "Arão e Hur apoiaram os braços de Moisés."),
  q("Qual tribo foi separada para o serviço ligado ao tabernáculo?", ["Levi","Judá","Benjamim","Dã"], "A", 3, "AT", "Números", "Números 3:5–9", "Os levitas foram apresentados para servir junto ao tabernáculo."),
  q("Qual objeto Moisés levantou para que os feridos por serpentes olhassem?", ["Uma serpente de bronze","Uma lança de ouro","Uma vara de prata","Uma pedra branca"], "A", 3, "AT", "Números", "Números 21:8–9", "Moisés fez uma serpente de bronze e a colocou sobre uma haste."),
  q("De qual monte Moisés viu a terra antes de morrer?", ["Nebo","Carmelo","Horebe","Tabor"], "A", 3, "AT", "Deuteronômio", "Deuteronômio 34:1–5", "Moisés subiu ao monte Nebo, de onde viu a terra."),
  q("Qual homem viveu 969 anos segundo a genealogia de Gênesis?", ["Matusalém","Enoque","Noé","Sete"], "A", 4, "AT", "Gênesis", "Gênesis 5:27", "A genealogia atribui a Matusalém 969 anos."),
  q("Qual era o nome do pai de Noé?", ["Lameque","Enos","Cainã","Jafé"], "A", 4, "AT", "Gênesis", "Gênesis 5:28–29", "Lameque foi o pai de Noé."),
  q("Quais eram os três filhos de Noé mencionados no relato do dilúvio?", ["Sem, Cam e Jafé","Caim, Abel e Sete","Rúben, Simeão e Levi","Esaú, Jacó e José"], "A", 4, "AT", "Gênesis", "Gênesis 6:10", "Os filhos mencionados são Sem, Cam e Jafé."),
  q("Qual rei de Salém trouxe pão e vinho a Abrão?", ["Melquisedeque","Abimeleque","Balaque","Faraó"], "A", 4, "AT", "Gênesis", "Gênesis 14:18", "Melquisedeque, rei de Salém e sacerdote, trouxe pão e vinho."),
  q("Qual era o nome da serva de Sara que deu à luz Ismael?", ["Hagar","Zilpa","Bila","Miriã"], "A", 4, "AT", "Gênesis", "Gênesis 16:1–4", "Hagar era serva egípcia de Sara."),
  q("Como se chamava a mãe de José e Benjamim?", ["Raquel","Lia","Rebeca","Sara"], "A", 4, "AT", "Gênesis", "Gênesis 35:24", "Raquel era a mãe de José e Benjamim."),
  q("Que nome José deu ao seu primeiro filho no Egito?", ["Manassés","Efraim","Gérson","Eleazar"], "A", 4, "AT", "Gênesis", "Gênesis 41:51", "José deu ao primogênito o nome Manassés."),
  q("Qual era o nome do segundo filho de José no Egito?", ["Efraim","Manassés","Levi","Gade"], "A", 4, "AT", "Gênesis", "Gênesis 41:52", "Efraim foi o nome dado ao segundo filho."),
  q("Qual região do Egito foi dada à família de José para morar?", ["Gósen","Midiã","Moabe","Edom"], "A", 4, "AT", "Gênesis", "Gênesis 47:5–6", "O faraó permitiu que a família de José habitasse em Gósen."),
  q("Qual era o nome da mãe de Moisés?", ["Joquebede","Miriã","Débora","Rute"], "A", 4, "AT", "Êxodo", "Êxodo 6:20", "Joquebede era esposa de Anrão e mãe de Arão e Moisés."),
  q("Qual artesão foi chamado para trabalhar na construção do tabernáculo?", ["Bezalel","Sansão","Neemias","Esdras"], "A", 4, "AT", "Êxodo", "Êxodo 31:1–5", "Bezalel recebeu habilidade para realizar trabalhos artísticos."),
  q("Quem ajudou Bezalel na obra do tabernáculo?", ["Aoliabe","Mardoqueu","Natã","Joabe"], "A", 4, "AT", "Êxodo", "Êxodo 31:6", "Aoliabe foi designado para trabalhar com Bezalel."),
  q("Qual líder foi engolido pela terra após se rebelar contra Moisés?", ["Corá","Balaão","Jetro","Calebe"], "A", 4, "AT", "Números", "Números 16:1–3,31–33", "A rebelião de Corá e seus companheiros terminou com a abertura da terra."),
  q("Qual sacerdote morreu no monte Hor?", ["Arão","Samuel","Eli","Zadoque"], "A", 4, "AT", "Números", "Números 20:25–28", "Arão morreu no monte Hor, e Eleazar recebeu suas vestes."),
  q("Que filho de Arão recebeu as vestes sacerdotais no monte Hor?", ["Eleazar","Nadabe","Abiú","Samuel"], "A", 4, "AT", "Números", "Números 20:26–28", "Moisés vestiu Eleazar com as vestes de Arão."),
  q("Qual rei mandou chamar Balaão para amaldiçoar Israel?", ["Balaque","Davi","Ciro","Saul"], "A", 4, "AT", "Números", "Números 22:2–6", "Balaque, rei de Moabe, enviou mensageiros a Balaão."),
  q("Que animal falou com Balaão durante a viagem?", ["Uma jumenta","Um camelo","Um cavalo","Uma ovelha"], "A", 4, "AT", "Números", "Números 22:28", "O relato descreve a jumenta falando com Balaão.")
);

function q(text, options, correct, difficulty, testament, book, reference, explanation) {
  return { id: cryptoId(text), text, options, correct, difficulty, testament, book, reference, explanation };
}
function cryptoId(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  return Math.abs(hash).toString(36);
}

function resetPreviousEconomy() {
  if (gameStorage.getItem("biblia_economy_reset_v2") === "done") return;
  const keys = Array.from({ length:gameStorage.length }, (_, index) => gameStorage.key(index));
  keys.filter(key => key.startsWith("biblia_attempts_")).forEach(key => gameStorage.removeItem(key));
  ["biblia_wallet","biblia_inventory","biblia_unlocked_modes","biblia_sections_initialized"]
    .forEach(key => gameStorage.removeItem(key));
  gameStorage.setItem("biblia_economy_reset_v2", "done");
}

function readStoredState() {
  resetPreviousEconomy();
  if (gameStorage.getItem("biblia_sections_initialized") !== "true") {
    gameStorage.setItem("biblia_unlocked_modes", JSON.stringify(["PENTATEUCH"]));
    gameStorage.setItem("biblia_sections_initialized", "true");
  }
  const inventory = JSON.parse(gameStorage.getItem("biblia_inventory") ||
    '{"skins":[],"hair":[],"outfits":[],"backgrounds":[],"glasses":[],"hats":[],"accessories":[]}');
  inventory.characterOutfits ||= [];
  return {
    playerName: gameStorage.getItem("biblia_player") || "",
    // Na nuvem, a conta e a sessão vêm do Supabase.
    account: cloud.enabled ? null : JSON.parse(gameStorage.getItem("biblia_account") || JSON.stringify(defaultAccount)),
    loggedIn: !cloud.enabled && gameStorage.getItem("biblia_logged_in") === "true",
    profile: JSON.parse(gameStorage.getItem("biblia_profile") || '{"sex":"male","skin":"#D98A6A","hairStyle":"bagunçado","eyeColor":"#5B3A29","hairColor":"#A44A32","outfit":"laranja","emotion":"neutral"}'),
    inventory,
    wallet: Number(gameStorage.getItem("biblia_wallet") || 0),
    sound: gameStorage.getItem("biblia_sound") !== "off",
    profileConfigured: gameStorage.getItem("biblia_profile_configured") === "true",
    profileFirstCustomizationUsed: gameStorage.getItem("biblia_profile_free_used") === "true",
    unlockedModes: JSON.parse(gameStorage.getItem("biblia_unlocked_modes") || '["PENTATEUCH"]')
  };
}

let state = {
  ...readStoredState(),
  screen: "lobby",
  mode: "PENTATEUCH",
  level: 0,
  selected: null,
  confirmed: false,
  score: 0,
  questions: [],
  usedIds: new Set(),
  gameMode: null,
  trophyEligible: false,
  lifelines: { eliminate: true, hint: true, skips: [true, true, true] },
  helpExpressionActive: false,
  confirmationExpressionActive: false,
  hintOpen: false,
  audioContext: null,
  timeWarningPlayed: false,
  levelTransitionReady: false,
  timerId: null,
  timerCallback: null,
  timerTickAt: null,
  eliminationAnimationActive: false,
  eliminationResult: null,
  eliminationResultQuestion: null,
  lastHintCorrectFirst: null,
  secondsLeft: 30
};

const characterCatalogState = { data:null, error:"" };
let characterCatalogRequest = 0;
const femaleHintCharacters = new Set([
  "Abigail","Áfia","Ana","Débora","Ester","Eva","Febe","Isabel","Lídia","Maria",
  "Maria de Betânia","Marta","Miriã","Noemi","Priscila","Raabe","Rebeca","Rute",
  "Sara","Sulamita","Tamar","Asenate"
]);

function hintCharacterProfile(character) {
  const sex = femaleHintCharacters.has(character.name) ? "female" : "male";
  const profile = { sex, hintCharacterName:character.name };
  if (!characterCatalogState.data) return profile;
  const gender = sex === "female" ? "feminino" : "masculino";
  const outfits = characterCatalogState.data.conjuntos.filter(outfit =>
    outfit.categoria === "tempos-biblicos" && outfit.genero === gender);
  if (!outfits.length) throw new Error(`Não há trajes bíblicos disponíveis para ${gender}.`);
  const outfit = outfits[Math.floor(Math.random() * outfits.length)];
  profile.character = {
    ...CharacterCatalog.defaultOptions(characterCatalogState.data, sex),
    outfitId:outfit.id
  };
  return profile;
}

function refreshSvgAvatars() {
  document.querySelectorAll(".svg-avatar").forEach(element => {
    let profile = state.profile;
    if (element.dataset.avatarSource === "hint") {
      try {
        profile = hintCharacterProfile({ name:decodeURIComponent(element.dataset.hintCharacter) });
      } catch (error) {
        console.error("Erro ao atualizar o personagem da dica:", error);
        return;
      }
    } else if (element.dataset.avatarSource === "preview") {
      try {
        profile = JSON.parse(decodeURIComponent(element.dataset.avatarProfile));
      } catch (error) {
        console.error("Erro ao atualizar a prévia do conjunto:", error);
        return;
      }
    }
    element.outerHTML = avatarMarkup(element.dataset.emotion, element.dataset.compact === "true", profile);
  });
}

const eyeColorSvgCache = new Map();
function eyeColoredSvgUrl(url, color) {
  const cacheKey = `${url}|${color}`;
  if (!eyeColorSvgCache.has(cacheKey)) {
    const request = fetch(url).then(async response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const source = await response.text();
      const svg = new DOMParser().parseFromString(source, "image/svg+xml");
      if (svg.querySelector("parsererror")) throw new Error("SVG de expressão inválido.");
      const irises = svg.querySelectorAll(".iris");
      if (!irises.length) return null;
      irises.forEach(iris => iris.style.setProperty("fill", color));
      const output = new XMLSerializer().serializeToString(svg.documentElement);
      return URL.createObjectURL(new Blob([output], { type:"image/svg+xml" }));
    });
    eyeColorSvgCache.set(cacheKey, request);
    request.catch(() => eyeColorSvgCache.delete(cacheKey));
  }
  return eyeColorSvgCache.get(cacheKey);
}

document.addEventListener("load", event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.dataset.eyeColor ||
      image.dataset.eyeColorApplied === image.dataset.eyeColor) return;
  const color = image.dataset.eyeColor;
  image.dataset.eyeColorApplied = color;
  eyeColoredSvgUrl(image.dataset.svgUrl, color).then(url => {
    if (url && image.isConnected && image.dataset.eyeColorApplied === color) image.src = url;
  }).catch(error => {
    delete image.dataset.eyeColorApplied;
    console.error("Erro ao aplicar a cor dos olhos:", error);
  });
}, true);

function avatarMarkup(emotion = "neutral", compact = false, profile = state.profile, lazy = false) {
  const source = typeof profile?.hintCharacterName === "string" ? "hint" :
    profile !== state.profile ? "preview" : "player";
  const profileAttribute = source === "preview"
    ? ` data-avatar-profile="${encodeURIComponent(JSON.stringify(profile))}"` : "";
  const hintCharacterAttribute = source === "hint"
    ? ` data-hint-character="${encodeURIComponent(profile.hintCharacterName)}"` : "";
  const opening = `<div class="svg-avatar${compact ? " compact" : ""}" data-emotion="${escapeHtml(emotion)}" data-compact="${compact}" data-avatar-source="${source}"${profileAttribute}${hintCharacterAttribute}>`;
  if (!characterCatalogState.data) {
    const message = characterCatalogState.error
      ? "Não foi possível carregar o catálogo de personagens."
      : "Carregando personagem…";
    return `${opening}<span class="svg-avatar-error">${message}</span></div>`;
  }
  try {
    const layers = CharacterCatalog.buildLayers(characterCatalogState.data, profile, emotion);
    return `${opening}
      ${layers.map(layer => `<img${lazy ? ' loading="lazy"' : ""} src="${escapeHtml(layer.url)}" data-svg-url="${escapeHtml(layer.url)}"${layer.eyeColor ? ` data-eye-color="${escapeHtml(layer.eyeColor)}"` : ""} alt="" style="z-index:${layer.order}" />`).join("")}
    </div>`;
  } catch (error) {
    console.error("Erro ao montar personagem:", error);
    return `${opening}<span class="svg-avatar-error">Não foi possível montar o personagem.</span></div>`;
  }
}

async function loadCharacterCatalog() {
  const request = ++characterCatalogRequest;
  try {
    const response = await fetch("/Imagens/personagens-jogo/dados.json", { cache:"no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = CharacterCatalog.validateCatalog(await response.json());
    if (request !== characterCatalogRequest) return;
    characterCatalogState.data = data;
    characterCatalogState.error = "";
  } catch (error) {
    if (request !== characterCatalogRequest) return;
    characterCatalogState.error = error.message;
    console.error("Erro ao carregar o catálogo de personagens:", error);
  }
  refreshSvgAvatars();
  if (document.querySelector("#svgOptions")) renderSvgOptions();
  if (state.screen === "shop") openShop(state.shopTab || "character", state.shopCategory || "estilo-geral");
}

loadCharacterCatalog();

const modeOptionDetails = [
  ["PENTATEUCH","Pentateuco","Gênesis a Deuteronômio","▣"],
  ["HISTORY","Livros Históricos","Josué a Ester","▥"],
  ["POETRY","Livros Poéticos","Jó a Cantares","♫"],
  ["MAJOR","Profetas Maiores","Isaías a Daniel","◇"],
  ["MINOR","Profetas Menores","Oseias a Malaquias","◈"],
  ["GOSPEL_ACTS","Evangelhos e Atos","Mateus a Atos","✚"],
  ["PAULINE","Cartas Paulinas","Romanos a Filemom","✉"],
  ["GENERAL","Cartas Gerais","Hebreus a Judas","✦"],
  ["REVELATION","Apocalipse","Profecia final","♛"],
  ["AT","Antigo Testamento","Todas as seções do AT","▥"],
  ["NT","Novo Testamento","Todas as seções do NT","✚"],
  ["ALL","Bíblia Toda","Todo o Antigo e Novo Testamento","▣"]
];

const interfaceIcons = {
  home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/>',
  chart:'<path d="M4 20h16M6 17v-5m6 5V5m6 12V9"/>',
  library:'<path d="M4 20V4h4v16M9 20V4h4v16m2-15 3-1 3 15-3 1z"/><path d="M4 8h4m1 0h4"/>',
  trophy:'<path d="M7 4h10v4a5 5 0 0 1-10 0zM9 21h6m-3-8v8M7 6H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4"/>',
  shop:'<path d="M4 9h16l-1 11H5zM8 9V7a4 4 0 0 1 8 0v2"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.1-1.5 2.5M12 17h.01"/>',
  district:'<circle cx="12" cy="7" r="3"/><path d="M6 20v-1a6 6 0 0 1 12 0v1M4 12a3 3 0 0 0-1 5m17-5a3 3 0 0 1 1 5"/>',
  character:'<circle cx="12" cy="7" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2M18 4v4m-2-2h4"/>',
  crown:'<path d="m3 7 4 3 5-6 5 6 4-3-2 10H5zM5 20h14"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>'
};

function interfaceIcon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${interfaceIcons[name]}</svg>`;
}

function formatTalents(value) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits:2, maximumFractionDigits:2 });
}

function nextSectionPrice() {
  const purchased = modes.filter(mode => mode.books && mode.value !== "PENTATEUCH" && state.unlockedModes.includes(mode.value)).length;
  return Math.round(5000 * 1.2 ** purchased) / 100;
}

function modeOptionsMarkup() {
  return modeOptionDetails.map(([value,name,description,icon]) => {
    const aggregate = ["AT","NT","ALL"].includes(value);
    const unlocked = state.unlockedModes.includes(value);
    const secondary = aggregate
      ? (unlocked ? "Desbloqueado automaticamente" : "Bloqueado · desbloqueio automático")
      : `${description}${unlocked ? "" : ` · Bloqueado · ${formatTalents(nextSectionPrice())} talentos`}`;
    return `<button class="mode-option ${state.mode === value ? "selected" : ""} ${unlocked ? "" : "locked"}" data-mode="${value}">
      <span class="mode-icon">${icon}</span>
      <span><strong>${name}</strong><small>${secondary}</small></span>
      <i aria-hidden="true">${unlocked ? "✓" : interfaceIcon("lock")}</i>
    </button>`;
  }).join("");
}

function bindModeOptions() {
  document.querySelectorAll(".mode-option").forEach(button => button.addEventListener("click", () => {
    const mode = button.dataset.mode;
    if (!state.unlockedModes.includes(mode)) {
      unlockMode(mode);
      return;
    }
    selectMode(mode);
  }));
}

function selectMode(mode) {
  state.mode = mode;
  document.querySelectorAll(".mode-option").forEach(option => option.classList.toggle("selected", option.dataset.mode === mode));
  const roundMode = document.querySelector("#roundMode");
  if (roundMode) roundMode.value = mode;
}

function topNavMarkup(active = "") {
  const progress = playerTrophyProgress(getLibraryData());
  const links = [
    ["navHome", "Início", "home", "home"],
    ["navPerformance", "Meu Desempenho", "chart", "performance"],
    ["navLibrary", "Biblioteca", "library", "library"],
    ["navAchievements", "Conquistas", "trophy", "achievements"],
    ["shopButton", "Loja", "shop", "shop"],
    ["navDistrict", "Distrito", "district", "district"],
    ["navChallenge", "Desafiar", "trophy", "challenge"],
    ["navHelp", "Como jogar", "help", "help"]
  ];
  return `<nav class="top-nav" aria-label="Menu principal">
    <button class="brand-lockup" id="brandHome" aria-label="BibliaPlay: voltar ao início">
      <span class="brand-book">${interfaceIcon("library")}</span><strong>BibliaPlay</strong>
    </button>
    <button class="nav-menu-toggle" id="navToggle" aria-label="Abrir menu" aria-expanded="false" aria-controls="navLinks">☰</button>
    <div class="nav-links" id="navLinks">
      ${links.map(([id, label, icon, key]) => `<button class="nav-link${active === key ? " active" : ""}" id="${id}"${active === key ? ' aria-current="page"' : ""} aria-label="${label}" title="${label}">${interfaceIcon(icon)}<small>${label}</small></button>`).join("")}
    </div>
    <div class="nav-profile">
      <button class="language-button">PT <span>⌄</span></button>
      <div class="nav-player">
        <button class="avatar-button" id="profileMenuToggle" title="Opções do perfil" aria-label="Opções do perfil" aria-expanded="false" aria-controls="profileMenu">${avatarMarkup("neutral", true)}</button>
        <span class="player-level">Nível ${progress.level}</span>
        <div class="profile-menu" id="profileMenu" hidden>
          <strong class="profile-menu-username">@${escapeHtml(state.account?.username || "")}</strong>
          <button id="customizeCharacter">Personalizar personagem</button>
          ${globalThis.MEU_FAROL_PUBLISHED ? "" : '<a id="navCharacterStudio" href="personagens.html">Estúdio de Personagens</a>'}
          <button id="editName">Editar jogador</button>
          <button id="logoutAccount">Sair da conta</button>
        </div>
      </div>
      <button class="logout-button" id="soundToggle">${state.sound ? "Som ligado" : "Som desligado"} <span>♪</span></button>
    </div>
  </nav>`;
}

function bindTopNav() {
  const profileToggle = document.querySelector("#profileMenuToggle");
  const profileMenu = document.querySelector("#profileMenu");
  const closeProfileMenu = () => {
    profileMenu.hidden = true;
    profileToggle.setAttribute("aria-expanded", "false");
  };
  profileToggle.addEventListener("click", () => {
    profileMenu.hidden = !profileMenu.hidden;
    profileToggle.setAttribute("aria-expanded", String(!profileMenu.hidden));
  });
  const nav = document.querySelector(".top-nav");
  const container = nav.parentElement;
  container.addEventListener("click", event => {
    if (!event.target.closest(".nav-player")) closeProfileMenu();
  });
  container.addEventListener("keydown", event => {
    if (event.key === "Escape" && !profileMenu.hidden) {
      closeProfileMenu();
      profileToggle.focus();
    }
  });
  const navigate = action => () => {
    if (state.characterEditing) {
      state.profile = structuredClone(state.characterOriginalProfile);
      state.characterEditing = false;
    }
    if (state.screen === "challenge") {
      leaveChallengeView();
      state.screen = "lobby";
    }
    closeModal();
    action();
    syncBackgroundMusicForScreen();
  };
  document.querySelector("#customizeCharacter").addEventListener("click", navigate(() => openCharacterCustomizer("edit")));
  document.querySelector("#editName").addEventListener("click", navigate(editPlayerName));
  document.querySelector("#logoutAccount").addEventListener("click", navigate(() => logoutAccount()));
  document.querySelector("#soundToggle").addEventListener("click", toggleSound);
  document.querySelector("#brandHome").addEventListener("click", navigate(renderLobby));
  document.querySelector("#navHome").addEventListener("click", navigate(renderLobby));
  document.querySelector("#navPerformance").addEventListener("click", navigate(renderPerformance));
  document.querySelector("#navLibrary").addEventListener("click", navigate(renderLibrary));
  document.querySelector("#navAchievements").addEventListener("click", navigate(() => {
    renderLibrary("achievements");
    document.querySelector("#trophyShelf").scrollIntoView({ behavior:"smooth", block:"start" });
  }));
  document.querySelector("#shopButton").addEventListener("click", navigate(() => openShop()));
  document.querySelector("#navDistrict").addEventListener("click", navigate(renderDistrict));
  document.querySelector("#navChallenge").addEventListener("click", navigate(renderChallenge));
  document.querySelector("#navHelp").addEventListener("click", navigate(renderHelp));
  document.querySelector("#navToggle").addEventListener("click", event => {
    const links = document.querySelector("#navLinks");
    links.classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded", String(links.classList.contains("open")));
  });
}

function renderLobby() {
  if (state.loggedIn === false) {
    renderAccountScreen();
    return;
  }
  state.screen = "lobby";
  updateAggregateModes();
  const attempts = getPlayerAttempts().slice(0,5);
  const progress = playerTrophyProgress(getLibraryData());
  app.innerHTML = `
    <main class="dashboard-app">
      ${topNavMarkup("home")}

      <section class="dashboard">
        <div class="dashboard-hero-row">
          <article class="hero-banner">
            <div class="hero-glow" aria-hidden="true"></div>
            <div class="hero-sparkles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
            <div class="hero-copy">
              <span>Bem-vindo ao</span>
              <h1>BibliaPlay</h1>
              <p>Em busca do povo da Bíblia.</p>
            </div>
            <section class="round-setup" id="roundSetup" aria-labelledby="roundSetupTitle" hidden>
              <h2 id="roundSetupTitle" tabindex="-1">Selecione o modo</h2>
              <div class="round-setup-controls">
                <select id="roundMode" aria-labelledby="roundSetupTitle">
                  ${modeOptionDetails.map(([value,name]) => `<option value="${value}" ${state.mode === value ? "selected" : ""} ${state.unlockedModes.includes(value) ? "" : "disabled"}>${escapeHtml(name)}${state.unlockedModes.includes(value) ? "" : " · bloqueado"}</option>`).join("")}
                </select>
                <div class="round-setup-actions">
                  <button class="round-confirm" id="confirmMode" type="button">Iniciar</button>
                  <button class="round-cancel" id="cancelModeSelection" type="button">Cancelar</button>
                </div>
              </div>
            </section>
            <button class="hero-start" id="startGame" type="button" aria-expanded="false" aria-controls="roundSetup">Nova Rodada</button>
            <div class="lobby-character" aria-hidden="true">
              ${avatarMarkup("neutral", true)}
            </div>
          </article>

          <article class="talent-card">
            <div class="talent-heading">
              <div class="trophy-icon">${interfaceIcon("crown")}</div>
              <div><small>Seu Perfil &amp; Talentos</small><strong id="talentScore">${formatTalents(state.wallet)}</strong></div>
            </div>
            <button class="top-button" id="rankingButton">${interfaceIcon("trophy")} Top 10 Rankings</button>
            <div class="profile-quick-links">
              <div class="profile-progress" title="${progress.earned} de ${progress.maximum} troféus conquistados. A progressão exige também os livros de cada seção."><small>PROGRESSO</small><strong>Nível ${progress.level} · ${progress.earned}/${progress.maximum}</strong></div>
              <button class="outfit-collection" id="outfitCollection">${interfaceIcon("character")}<span>Coleção de<br>Trajes</span></button>
            </div>
          </article>
        </div>

        <div class="dashboard-bottom-row">
          <article class="white-card ranking-card">
            <header class="card-header">
              <h2><span>♛</span> Meu Progresso</h2>
              <button id="viewAll">Ver todos <b>→</b></button>
            </header>
            <div class="ranking-list">
              ${attempts.length ? attempts.map((entry,index) => `
                <div class="champion-row attempt-row">
                  <span class="rank-position">${index + 1}</span>
                  <span class="champion-avatar attempt-icon">${entry.reason === "WIN" ? "✓" : entry.reason === "STOP" ? "■" : "×"}</span>
                  <strong class="champion-name">${formatAttemptDate(entry.date)}</strong>
                  <span class="champion-score">${entry.score.toLocaleString("pt-BR")}</span>
                  <span class="champion-trophy">♛</span>
                </div>`).join("") : `
                <div class="empty-ranking"><span>${interfaceIcon("trophy")}</span><strong>Seu progresso começa agora</strong><small>Complete uma partida para registrar data e pontuação.</small></div>`}
            </div>
          </article>

          <article class="white-card mode-card">
            <header class="card-header"><h2><span>◎</span> Modo do Jogo</h2></header>
            <div class="mode-options">
              ${modeOptionsMarkup()}
            </div>
          </article>
        </div>
      </section>
    </main>
  `;
  bindTopNav();
  document.querySelector("#startGame").addEventListener("click", openRoundSetup);
  document.querySelector("#cancelModeSelection").addEventListener("click", closeRoundSetup);
  document.querySelector("#confirmMode").addEventListener("click", ensurePlayerThenStart);
  document.querySelector("#roundMode").addEventListener("change", event => {
    const mode = event.currentTarget.value;
    if (!state.unlockedModes.includes(mode)) return;
    selectMode(mode);
  });
  document.querySelector("#rankingButton").addEventListener("click", () => renderDistrict());
  document.querySelector("#outfitCollection").addEventListener("click", () => openCharacterCustomizer("edit"));
  document.querySelector("#viewAll").addEventListener("click", () => renderPerformance());
  bindModeOptions();
  syncBackgroundMusicForScreen();
  playOpening();
}

function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}

function isValidUsername(value) {
  return /^[a-z][a-z0-9._]{2,19}$/.test(normalizeUsername(value));
}

function getRegisteredUsernames() {
  try {
    const stored = JSON.parse(gameStorage.getItem(usernameRegistryKey) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function isUsernameAvailable(username, email = "") {
  const normalized = normalizeUsername(username);
  const normalizedEmail = String(email).trim().toLowerCase();
  return !demoRankingUsers.some(user => user.username === normalized) &&
    !getRegisteredUsernames().some(entry =>
    normalizeUsername(entry.username) === normalized &&
    String(entry.email || "").trim().toLowerCase() !== normalizedEmail
  );
}

function saveRegisteredUsername(username, email) {
  const normalized = normalizeUsername(username);
  const normalizedEmail = String(email).trim().toLowerCase();
  const registered = getRegisteredUsernames().filter(entry =>
    String(entry.email || "").trim().toLowerCase() !== normalizedEmail
  );
  registered.push({ username:normalized, email:normalizedEmail });
  gameStorage.setItem(usernameRegistryKey, JSON.stringify(registered));
}

function renderDistrict(activeDivision = "church") {
  state.screen = "district";
  if (cloud.enabled) refreshCloudRanking(activeDivision);
  const organizations = state.account?.organizations || null;
  const linked = Boolean(organizations && Object.values(organizations).some(Boolean));
  const totalScore = getPlayerAttempts().reduce((total, attempt) => total + (Number(attempt.score) || 0), 0);
  const divisions = [
    { key:"church", label:"Minha Igreja" },
    { key:"district", label:"Meu Distrito" },
    { key:"field", label:"Meu Campo" },
    { key:"union", label:"Minha União" }
  ];
  const username = state.account?.username || "";
  const currentUser = username ? {
    username,
    avatar: username.charAt(0).toUpperCase(),
    score: totalScore,
    ...(organizations || defaultDistrictUnits),
    current: true
  } : null;
  const rankingByDivision = Object.fromEntries(divisions.map(division => {
    const groupValue = organizations?.[division.key] || defaultDistrictUnits[division.key];
    const members = (cloud.enabled ? cloudRankingUsers : demoRankingUsers).filter(user => user[division.key] === groupValue);
    if (currentUser && linked) members.push(currentUser);
    members.sort((left, right) => right.score - left.score);
    return [division.key, members];
  }));
  const currentPositions = Object.fromEntries(divisions.map(division => [
    division.key,
    currentUser && linked
      ? rankingByDivision[division.key].findIndex(user => user.current) + 1
      : null
  ]));
  const selectedDivision = divisions.find(division => division.key === activeDivision) || divisions[0];
  const selectedRanking = rankingByDivision[selectedDivision.key];
  const podiumUsers = selectedRanking.slice(0, 3);
  const podiumOrder = [podiumUsers[1], podiumUsers[0], podiumUsers[2]];

  app.innerHTML = `
    <main class="dashboard-app district-app">
      ${topNavMarkup("district")}
      <section class="district-content">
        <header class="district-heading">
          <span>COMUNIDADE BIBLIAPLAY</span>
          <h1>Pontuação geral</h1>
          <p>Veja sua posição e acompanhe os destaques da comunidade.</p>
        </header>
        <div class="district-notice">
          ${cloud.enabled
            ? `<strong>Ranking da comunidade</strong>
          <span>Aparecem os jogadores que vincularam o perfil a uma unidade.</span>`
            : `<strong>Prévia demonstrativa</strong>
          <span>Os concorrentes e as pontuações abaixo são fictícios. Seu cadastro e suas pontuações continuam neste navegador; o ranking real entre pessoas será conectado futuramente.</span>`}
        </div>
        ${!state.account ? `
          <section class="district-link-card">
            <h2>Vincule seu perfil</h2>
            <p>Entre ou cadastre-se para escolher um nome de usuário e associar seu perfil às unidades do sistema.</p>
            <button class="district-link-button" id="districtAccount">Entrar ou cadastrar</button>
          </section>
        ` : !username ? `
          <section class="district-username-card">
            <h2>Defina seu nome de usuário</h2>
            <p>Escolha um identificador exclusivo para aparecer nos rankings demonstrativos.</p>
            <label for="districtUsername">Nome de usuário</label>
            <div class="district-username-entry"><span>@</span><input id="districtUsername" maxlength="20" autocomplete="username" /></div>
            <small class="district-username-rules">3–20 caracteres; comece com uma letra. Use letras sem acento, números, ponto ou sublinhado.</small>
            <p class="district-username-error" id="districtUsernameError" role="alert"></p>
            <button class="district-link-button" id="saveDistrictUsername">Salvar nome de usuário</button>
          </section>
        ` : ""}
        ${state.account && !linked ? `
          <section class="district-link-card">
            <h2>Vincule-se às unidades cadastradas</h2>
            <p>Associe seu perfil à hierarquia disponível para ver sua posição demonstrativa em cada nível.</p>
            <div class="district-default-units">
              ${divisions.map(({key,label}) => `<span><small>${label}</small><strong>${escapeHtml(defaultDistrictUnits[key])}</strong></span>`).join("")}
            </div>
            <button class="district-link-button" id="linkDefaultDistrict">Vincular às unidades cadastradas</button>
          </section>
        ` : linked ? `
          <section class="district-membership">
            <header><h2>Minha comunidade</h2><button class="district-change-link" id="changeDistrictLink">Alterar</button></header>
            <div class="district-default-units">
              ${divisions.map(({key,label}) => `<span><small>${label}</small><strong>${escapeHtml(organizations[key] || defaultDistrictUnits[key])}</strong></span>`).join("")}
            </div>
          </section>
        ` : ""}
        <section class="district-rankings">
          <header class="district-rankings-heading">
            <div><h2>Minha posição</h2><span>Pontuação acumulada: ${totalScore.toLocaleString("pt-BR")}</span></div>
            <div class="district-viewer">
              <i class="district-viewer-avatar">${avatarMarkup("neutral", true)}</i>
              <span><small>Seu perfil</small><strong>${username ? `@${escapeHtml(username)}` : state.account ? "Defina seu nome de usuário" : "Entre ou cadastre-se"}</strong></span>
            </div>
          </header>
          <div class="district-rank-grid">
            ${divisions.map(({key,label}) => `
              <article class="district-rank-card ${currentPositions[key] ? "has-position" : ""}">
                <small>${label}</small>
                <strong>${linked ? escapeHtml(organizations[key] || defaultDistrictUnits[key]) : "Vínculo pendente"}</strong>
                <div class="district-rank-position"><span>${currentPositions[key] ? `#${currentPositions[key]}` : "—"}</span><small>de ${rankingByDivision[key].length} participantes</small></div>
              </article>
            `).join("")}
          </div>
        </section>
        <section class="district-leaderboard">
          <header class="district-leaderboard-heading">
            <div><h2>Top 3 · ${selectedDivision.label}</h2><span>Os três primeiros desta divisão</span></div>
            <div class="district-division-tabs" role="tablist" aria-label="Nível do ranking">
              ${divisions.map(({key,label}) => `<button role="tab" aria-selected="${selectedDivision.key === key}" class="${selectedDivision.key === key ? "active" : ""}" data-district-level="${key}">${label}</button>`).join("")}
            </div>
          </header>
          <div class="district-podium">
            ${podiumOrder.map((user,index) => {
              const place = index === 1 ? 1 : index === 0 ? 2 : 3;
              return user ? `
                <article class="district-podium-user place-${place} ${user.current ? "current-user" : ""}">
                  <div class="district-avatar ${user.current ? "my-avatar" : ""}">${user.current ? avatarMarkup("neutral", true) : escapeHtml(user.avatar)}</div>
                  <strong>@${escapeHtml(user.username)}</strong>
                  <span>${user.current ? "Você" : "Participante"}</span>
                  <div class="district-podium-step"><b>${place}º</b><small>${user.score.toLocaleString("pt-BR")} pts</small></div>
                </article>
              ` : `<article class="district-podium-user place-${place} empty-podium"><div class="district-avatar">?</div><strong>Sem participante</strong><span>—</span><div class="district-podium-step"><b>${place}º</b></div></article>`;
            }).join("")}
          </div>
          <div class="district-table-wrap">
            <table class="district-table">
              <thead><tr><th>Posição</th><th>Usuário</th><th>Pontuação</th><th>Igreja</th><th>Distrito</th><th>Campo</th></tr></thead>
              <tbody>
                ${selectedRanking.slice(0, 10).map((user,index) => `
                  <tr class="${user.current ? "current-user-row" : ""}">
                    <td><strong>#${index + 1}</strong></td>
                    <td><span class="district-table-user"><i class="district-table-avatar">${user.current ? avatarMarkup("neutral", true) : escapeHtml(user.avatar)}</i><b>@${escapeHtml(user.username)}${user.current ? " · Você" : ""}</b></span></td>
                    <td>${user.score.toLocaleString("pt-BR")} pts</td>
                    <td>${escapeHtml(user.church)}</td>
                    <td>${escapeHtml(user.district)}</td>
                    <td>${escapeHtml(user.field)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </section>
      </section>
    </main>
  `;
  bindTopNav();
  document.querySelector("#districtAccount")?.addEventListener("click", () => openAccountFlow());
  document.querySelector("#linkDefaultDistrict")?.addEventListener("click", linkToDefaultDistrict);
  document.querySelector("#changeDistrictLink")?.addEventListener("click", linkToDefaultDistrict);
  document.querySelector("#saveDistrictUsername")?.addEventListener("click", saveDistrictUsername);
  document.querySelectorAll("[data-district-level]").forEach(button => button.addEventListener("click", () => renderDistrict(button.dataset.districtLevel)));
}

function saveDistrictUsername() {
  const input = document.querySelector("#districtUsername");
  const username = normalizeUsername(input.value);
  const error = document.querySelector("#districtUsernameError");
  if (!isValidUsername(username)) {
    error.textContent = "Use 3–20 caracteres, começando por uma letra; somente letras sem acento, números, ponto e sublinhado.";
    input.focus();
    return;
  }
  if (!isUsernameAvailable(username, state.account.email)) {
    error.textContent = "Esse nome de usuário já está registrado neste navegador. Escolha outro.";
    input.focus();
    return;
  }
  state.account.username = username;
  saveRegisteredUsername(username, state.account.email);
  gameStorage.setItem("biblia_account", JSON.stringify(state.account));
  renderDistrict();
}

function linkToDefaultDistrict() {
  if (!state.account) {
    openAccountFlow();
    return;
  }
  state.account.organizations = { ...defaultDistrictUnits };
  gameStorage.setItem("biblia_account", JSON.stringify(state.account));
  if (cloud.enabled) saveCloudOrganizations(state.account.organizations);
  renderDistrict();
}

function renderModeSelection() {
  renderLobby();
  openRoundSetup();
}

function openRoundSetup() {
  const savedMode = gameStorage.getItem(getLastPlayedModeKey());
  const lastAttempt = savedMode ? null : getPlayerAttempts()[0];
  const lastMode = savedMode || modes.find(mode => mode.name === lastAttempt?.modeName)?.value;
  if (lastMode && modes.some(mode => mode.value === lastMode) && state.unlockedModes.includes(lastMode)) {
    selectMode(lastMode);
  } else if ((lastMode || !state.unlockedModes.includes(state.mode))) {
    selectMode("PENTATEUCH");
  }
  state.screen = "modeSelection";
  document.querySelector("#roundSetup").hidden = false;
  document.querySelector("#startGame").setAttribute("aria-expanded", "true");
  document.querySelector("#roundSetupTitle").focus();
}

function closeRoundSetup() {
  state.screen = "lobby";
  document.querySelector("#roundSetup").hidden = true;
  const start = document.querySelector("#startGame");
  start.setAttribute("aria-expanded", "false");
  start.focus();
}

function renderHelp() {
  state.screen = "help";
  app.innerHTML = `<main class="dashboard-app">
    ${topNavMarkup("help")}
    <section class="navigation-page help-page">
      <header><span>GUIA DO JOGADOR</span><h1>Como jogar</h1><p>Abra um tópico para conhecer o BibliaPlay.</p></header>
      <div class="help-topics">
        <details><summary>Começando uma rodada</summary><p>Na tela inicial, escolha Nova Rodada, selecione uma seção desbloqueada e clique em Iniciar. O Pentateuco está disponível no início; outras seções podem ser desbloqueadas com talentos. Se faltar uma configuração do personagem, faça-a antes de jogar.</p></details>
        <details><summary>Perguntas e pontuação</summary><p>Uma partida completa tem 16 perguntas: cinco fáceis, cinco moderadas, cinco difíceis e uma de Salomão. Selecione uma alternativa e confirme. O cronômetro de resposta dura 30 segundos. Cada acerto concede talentos; parar encerra a rodada com a pontuação alcançada. Ao errar ou deixar o tempo acabar, a pontuação cai pela metade, ou a zero na última pergunta. Os talentos já ganhos permanecem na carteira.</p></details>
        <details><summary>Ajudas durante a partida</summary><p>Use cada um dos três pulos uma vez, uma dica e uma roleta para eliminar alternativas erradas. A dica mostra dois personagens com respostas diferentes; o personagem associado à seção indica a correta. Na última pergunta, apenas a eliminação fica disponível.</p></details>
        <details><summary>Talentos, biblioteca e conquistas</summary><p>Use talentos para desbloquear seções e comprar livros disponíveis na loja. A biblioteca reúne os livros adquiridos e os troféus. Vencer uma seção em uma rodada válida aumenta seu progresso; o treino não concede troféu.</p></details>
        <details><summary>Perfil, desempenho e distrito</summary><p>O avatar no menu abre a personalização e os dados do jogador. Em Meu Desempenho, consulte suas partidas; em Distrito, acompanhe o ranking da comunidade vinculada ao perfil.</p></details>
        <details><summary>Desafiar amigos</summary><p>Com uma conta conectada, crie uma sala ou entre usando seu código. Criar uma sala custa 50 talentos; o organizador define as perguntas e uma taxa de participação. A taxa é cobrada ao iniciar e os prêmios são distribuídos conforme a classificação.</p></details>
      </div>
    </section>
  </main>`;
  bindTopNav();
}

function updateAggregateModes() {
  const oldTestament = ["PENTATEUCH","HISTORY","POETRY","MAJOR","MINOR"];
  const newTestament = ["GOSPEL_ACTS","PAULINE","GENERAL","REVELATION"];
  if (oldTestament.every(section => state.unlockedModes.includes(section))) {
    if (!state.unlockedModes.includes("AT")) state.unlockedModes.push("AT");
  }
  if (newTestament.every(section => state.unlockedModes.includes(section))) {
    if (!state.unlockedModes.includes("NT")) state.unlockedModes.push("NT");
  }
  if (state.unlockedModes.includes("AT") && state.unlockedModes.includes("NT")) {
    if (!state.unlockedModes.includes("ALL")) state.unlockedModes.push("ALL");
  }
  gameStorage.setItem("biblia_unlocked_modes", JSON.stringify(state.unlockedModes));
}

function showInsufficientBalance(message) {
  message.textContent = "Saldo insuficiente. Acerte mais perguntas para ganhar mais talentos!";
  message.hidden = false;
}

function unlockMode(mode) {
  if (["AT","NT","ALL"].includes(mode)) {
    showModal(`
      <h2>${mode === "AT" ? "Antigo Testamento" : mode === "NT" ? "Novo Testamento" : "Bíblia Toda"} bloqueado</h2>
      <p>${mode === "AT" ? "Desbloqueie todas as seções do Antigo Testamento." : mode === "NT" ? "Desbloqueie todas as seções do Novo Testamento." : "Desbloqueie o Antigo Testamento e o Novo Testamento."}</p>
      <div class="modal-actions"><button class="modal-primary" id="closeAggregate">Entendi</button></div>
    `);
    document.querySelector("#closeAggregate").addEventListener("click", closeModal);
    return;
  }
  const cost = nextSectionPrice();
  const names = {
    HISTORY:"Livros Históricos",
    POETRY:"Livros Poéticos",
    MAJOR:"Profetas Maiores",
    MINOR:"Profetas Menores",
    GOSPEL_ACTS:"Evangelhos e Atos",
    PAULINE:"Cartas Paulinas",
    GENERAL:"Cartas Gerais",
    REVELATION:"Apocalipse"
  };
  showModal(`
    <h2>Desbloquear ${names[mode]}</h2>
    <p>Saldo atual: <strong>♛ ${formatTalents(state.wallet)}</strong></p>
    <p>Custo: <strong>♛ ${formatTalents(cost)}</strong></p>
    <p class="insufficient-balance" id="unlockBalanceMessage" role="alert" hidden></p>
    <div class="modal-actions">
      <button class="modal-secondary" id="cancelUnlock">Cancelar</button>
      <button class="modal-primary" id="confirmUnlock">Desbloquear</button>
    </div>
  `);
  document.querySelector("#cancelUnlock").addEventListener("click", closeModal);
  let operation;
  document.querySelector("#confirmUnlock").addEventListener("click", async event => {
    if (typeof cloud !== "undefined" && cloud.enabled) {
      const button = event.currentTarget;
      const cancel = document.querySelector("#cancelUnlock");
      const nav = document.querySelector(".top-nav");
      button.disabled = true;
      cancel.disabled = true;
      if (nav) nav.inert = true;
      operation ||= crypto.randomUUID();
      try {
        await cloud.purchaseSection(mode, operation, Math.round(cost * 100));
        await refreshCloudEconomy();
        closeModal();
        if (state.screen === "modeSelection") renderModeSelection();
        else renderLobby();
      } catch (error) {
        const message = document.querySelector("#unlockBalanceMessage");
        message.textContent = error.message;
        message.hidden = false;
        console.error("Erro ao desbloquear seção:", error);
      } finally {
        button.disabled = false;
        cancel.disabled = false;
        if (nav) nav.inert = false;
      }
      return;
    }
    if (state.wallet < cost) {
      showInsufficientBalance(document.querySelector("#unlockBalanceMessage"));
      return;
    }
    state.wallet = Math.round((state.wallet - cost) * 100) / 100;
    state.unlockedModes.push(mode);
    updateAggregateModes();
    gameStorage.setItem("biblia_wallet", state.wallet);
    gameStorage.setItem("biblia_unlocked_modes", JSON.stringify(state.unlockedModes));
    closeModal();
    if (state.screen === "modeSelection") renderModeSelection();
    else renderLobby();
  });
}

function ensurePlayerThenStart() {
  if (state.profileConfigured) startGame();
  else openCharacterCustomizer();
}

function renderAccountScreen(mode = state.account ? "login" : "register") {
  state.screen = "account";
  openAccountFlow(mode, true);
}

function readAccountOrganizations() {
  const organizations = {
    union:document.querySelector("#accountUnion").value,
    field:document.querySelector("#accountField").value,
    district:document.querySelector("#accountDistrict").value,
    church:document.querySelector("#accountChurch").value
  };
  return Object.values(organizations).some(Boolean) ? organizations : null;
}

function setAccountOrganizationOptions(select, options, placeholder, root = false) {
  select.innerHTML = `<option value="">${placeholder}</option>${options.map(option =>
    `<option value="${escapeHtml(option.name)}">${escapeHtml(option.name)}</option>`
  ).join("")}`;
  select.value = "";
  select.disabled = !root && options.length === 0;
}

function bindAccountOrganizationFilters(hierarchy) {
  const union = document.querySelector("#accountUnion");
  const field = document.querySelector("#accountField");
  const district = document.querySelector("#accountDistrict");
  const church = document.querySelector("#accountChurch");
  setAccountOrganizationOptions(union, hierarchy, "Selecione uma União", true);
  setAccountOrganizationOptions(field, [], "Selecione um Campo");
  setAccountOrganizationOptions(district, [], "Selecione um Distrito");
  setAccountOrganizationOptions(church, [], "Selecione uma Igreja");

  union.addEventListener("change", () => {
    const selectedUnion = hierarchy.find(option => option.name === union.value);
    setAccountOrganizationOptions(field, selectedUnion ? selectedUnion.fields : [], "Selecione um Campo");
    setAccountOrganizationOptions(district, [], "Selecione um Distrito");
    setAccountOrganizationOptions(church, [], "Selecione uma Igreja");
  });
  field.addEventListener("change", () => {
    const selectedUnion = hierarchy.find(option => option.name === union.value);
    const selectedField = selectedUnion?.fields.find(option => option.name === field.value);
    setAccountOrganizationOptions(district, selectedField ? selectedField.districts : [], "Selecione um Distrito");
    setAccountOrganizationOptions(church, [], "Selecione uma Igreja");
  });
  district.addEventListener("change", () => {
    const selectedUnion = hierarchy.find(option => option.name === union.value);
    const selectedField = selectedUnion?.fields.find(option => option.name === field.value);
    const selectedDistrict = selectedField?.districts.find(option => option.name === district.value);
    setAccountOrganizationOptions(church, selectedDistrict ? selectedDistrict.churches : [], "Selecione uma Igreja");
  });
}

function logoutAccount() {
  if (cloud.enabled) {
    logoutCloudAccount();
    return;
  }
  state.loggedIn = false;
  gameStorage.setItem("biblia_logged_in", "false");
  window.syncDevicePreviewAccess?.();
  renderAccountScreen("login");
}

function finishAccountLogin(account) {
  state.playerName = account.name;
  if (typeof cloud === "undefined" || !cloud.enabled) {
    state.profile.sex = account.sex;
    if (isMasterAccount(account)) state.wallet = 500;
  }
  state.loggedIn = true;
  state.profileConfigured = true;
  gameStorage.setItem("biblia_wallet", String(state.wallet));
  gameStorage.setItem("biblia_logged_in", "true");
  gameStorage.setItem("biblia_player", account.name);
  gameStorage.setItem("biblia_account", JSON.stringify(account));
  gameStorage.setItem("biblia_profile", JSON.stringify(state.profile));
  gameStorage.setItem("biblia_profile_configured", "true");
  window.syncDevicePreviewAccess?.();
  closeModal();
  renderLobby();
}

async function hashLocalPassword(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name:"PBKDF2", hash:"SHA-256", salt:new TextEncoder().encode(salt), iterations:600000 }, key, 256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function secureLocalAccount({ password, ...account }) {
  const passwordSalt = crypto.randomUUID();
  return { ...account, passwordSalt, passwordHash:await hashLocalPassword(password, passwordSalt) };
}

// Retorna a conta sem senha em texto simples, ou null se a senha estiver errada.
async function verifyLocalAccount(account, password) {
  if (account.passwordHash) {
    return await hashLocalPassword(password, account.passwordSalt) === account.passwordHash ? account : null;
  }
  return password === String(account.password || "") ? secureLocalAccount({ ...account, password }) : null;
}

function openAccountFlow(mode, asPage = false) {
  const account = cloud.enabled
    ? (mode === "login" ? state.account || { email:"" } : null)
    : mode === "login" && state.account ? state.account : (mode === "register" ? null : (state.account ? state.account : null));
  const accountMarkup = `
    <form class="account-modal" id="accountForm">
      <div class="account-tabs">
        <button type="button" class="${account ? "" : "active"}" id="registerTab">Cadastrar</button>
        <button type="button" class="${account ? "active" : ""}" id="loginTab">Entrar</button>
      </div>
      <h2>${account ? "Entrar na sua conta" : "Criar minha conta"}</h2>
      ${account ? `
        <div class="account-fields">
          <label>Email<input id="accountEmail" type="email" value="${escapeHtml(account.email || "")}" autocomplete="email"></label>
          <label>Senha<input id="accountPassword" type="password" autocomplete="current-password"></label>
          ${account.email === defaultAccount.email ? `<small class="account-default-hint">Conta padrão: <strong>${escapeHtml(defaultAccount.email)}</strong> · senha <strong>${escapeHtml(defaultAccount.password)}</strong></small>` : ""}
          <small class="account-auth-error" id="accountAuthError" role="alert"></small>
        </div>
      ` : `
        <div class="account-fields">
          <label>Nome completo<input id="accountName" maxlength="24" value="${escapeHtml(state.playerName)}" autocomplete="name"></label>
          <label>Nome de usuário<input id="accountUsername" maxlength="20" autocomplete="username" placeholder="ex.: ana.silva"></label>
          <small class="account-username-rules">Obrigatório e exclusivo ${cloud.enabled ? "" : "neste navegador"}: 3–20 caracteres, começa com letra; use letras sem acento, números, ponto ou sublinhado.</small>
          <small class="account-username-error" id="accountUsernameError" role="alert"></small>
          <div class="account-row">
            <label>Data de nascimento<input id="accountBirth" type="date" autocomplete="bday"></label>
            <label>Sexo<select id="accountSex"><option value="male">Masculino</option><option value="female">Feminino</option></select></label>
          </div>
          <label>Email<input id="accountEmail" type="email" autocomplete="email"></label>
          <label>Senha<input id="accountPassword" type="password" minlength="${cloud.enabled ? 8 : 4}" autocomplete="new-password"></label>
          <small class="account-auth-error" id="accountAuthError" role="alert"></small>
            <div class="account-org-section">
              <strong>Vinculação comunitária <small>(opcional)</small></strong>
              <p>Selecione União, Campo, Distrito e Igreja em sequência para filtrar as opções. A vinculação também pode ser feita depois pela aba Distrito.</p>
              <div class="account-org-fields">
                <label>União
                  <select id="accountUnion"><option value="">Selecione uma União</option></select>
                </label>
                <label>Campo
                  <select id="accountField" disabled><option value="">Selecione um Campo</option></select>
                </label>
                <label>Distrito
                  <select id="accountDistrict" disabled><option value="">Selecione um Distrito</option></select>
                </label>
                <label>Igreja
                  <select id="accountChurch" disabled><option value="">Selecione uma Igreja</option></select>
                </label>
              </div>
            </div>
        </div>
      `}
      <div class="modal-actions">
        ${asPage ? "" : '<button type="button" class="modal-secondary" id="cancelAccount">Cancelar</button>'}
        <button type="submit" class="modal-primary" id="saveAccount">${account ? "Entrar" : "Criar conta"}</button>
      </div>
    </form>
  `;
  if (asPage) {
    document.querySelector(".modal-backdrop")?.remove();
    app.innerHTML = `<main class="account-entry-screen"><section class="account-entry-card">
      <span class="account-entry-brand">BibliaPlay</span>${accountMarkup}
    </section></main>`;
  } else {
    showModal(accountMarkup);
    document.querySelector(".modal-backdrop").classList.add("account-flow-backdrop");
    document.querySelector("#cancelAccount").addEventListener("click", closeModal);
  }
  document.querySelector("#registerTab")?.addEventListener("click", () => openAccountFlow("register", asPage));
  document.querySelector("#loginTab")?.addEventListener("click", () => openAccountFlow("login", asPage));
  if (!account) bindAccountOrganizationFilters(accountOrganizationHierarchy);

  document.querySelector("#accountForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (cloud.enabled) {
      submitCloudAccount(Boolean(account));
      return;
    }
    if (account) {
      const email = document.querySelector("#accountEmail").value.trim().toLowerCase();
      const password = document.querySelector("#accountPassword").value;
      const verified = email === String(account.email || "").trim().toLowerCase()
        ? await verifyLocalAccount(account, password) : null;
      if (!verified) {
        document.querySelector(".account-modal").classList.add("account-error");
        document.querySelector("#accountAuthError").textContent = "Email ou senha incorretos. Confira os dados cadastrados.";
        return;
      }
      state.account = verified;
      finishAccountLogin(verified);
      return;
    }
    const name = document.querySelector("#accountName").value.trim();
    const username = normalizeUsername(document.querySelector("#accountUsername").value);
    const birth = document.querySelector("#accountBirth").value;
    const sex = document.querySelector("#accountSex").value;
    const email = document.querySelector("#accountEmail").value.trim();
    const password = document.querySelector("#accountPassword").value;
    const usernameError = document.querySelector("#accountUsernameError");
    if (!isValidUsername(username)) {
      usernameError.textContent = "Informe um nome com 3–20 caracteres, começando por uma letra, sem espaços ou acentos.";
      document.querySelector("#accountUsername").focus();
      return;
    }
    if (!isUsernameAvailable(username, email)) {
      usernameError.textContent = "Esse nome já está registrado ou reservado para a demonstração. Escolha outro.";
      document.querySelector("#accountUsername").focus();
      return;
    }
    const organizations = readAccountOrganizations();
    if (name.length < 2 || !birth || !email.includes("@") || password.length < 4) {
      document.querySelector(".account-modal").classList.add("account-error");
      return;
    }
    state.playerName = name;
    state.profile.sex = sex;
    state.account = await secureLocalAccount({ name, username, birth, sex, email, password, organizations });
    state.wallet = isMasterAccount(state.account) ? 500 : 0;
    state.loggedIn = true;
    gameStorage.setItem("biblia_wallet", String(state.wallet));
    gameStorage.setItem("biblia_logged_in", "true");
    saveRegisteredUsername(username, email);
    gameStorage.setItem("biblia_player", name);
    gameStorage.setItem("biblia_account", JSON.stringify(state.account));
    gameStorage.setItem("biblia_profile", JSON.stringify(state.profile));
    window.syncDevicePreviewAccess?.();
    closeModal();
    openCharacterCustomizer();
  });
}

function openCharacterCustomizer(mode = "initial", outfitId = null) {
  state.characterEditMode = mode;
  state.characterEditing = true;
  state.characterOriginalProfile = structuredClone(state.profile);
  state.characterPendingProfile = structuredClone(state.profile);
  delete state.characterPendingProfile.svgParts;
  if (characterCatalogState.data) {
    state.characterPendingProfile.character = CharacterCatalog.characterOptions(
      characterCatalogState.data, state.characterPendingProfile
    );
    if (outfitId) {
      state.characterPendingProfile.character.outfitId = outfitId;
      const outfit = characterCatalogState.data.conjuntos.find(item => item.id === outfitId);
      const shirt = outfit?.variacoes_shirt?.find(item => item.item_id === outfit.itens.shirt);
      if (shirt) state.characterPendingProfile.character.shirtColor = shirt.cor;
    }
  }
  app.innerHTML = `
    <div class="character-container">
      ${topNavMarkup()}
    <main class="character-app">
      <section class="character-shell">
        <h1>PERSONALIZE SEU PERSONAGEM</h1>
        <div class="character-layout">
          <section class="character-preview">
            ${avatarMarkup("neutral", false, state.characterPendingProfile)}
          </section>
          <aside class="character-panel">
            <h2>PERSONALIZAR</h2>
            <div class="custom-mode-note">${mode === "initial" ? "Primeira personalização gratuita" : `Alterações pagas · ♛ ${characterCustomizationCost} por opção`}</div>
            <div class="custom-section">
              <strong>Sexo</strong>
              <div class="sex-options" id="sexOptions"></div>
            </div>
            <div id="svgOptions"></div>
            <p id="svgCatalogStatus" class="svg-catalog-status" role="status"></p>
            <p class="insufficient-balance" id="characterBalanceMessage" role="alert" hidden></p>
            <div class="character-actions">
              <button class="character-ready" id="characterReady">PRONTO ✓</button>
              <button class="character-back" id="characterBack">VOLTAR</button>
            </div>
          </aside>
        </div>
      </section>
    </main>
    </div>
  `;
  bindTopNav();
  bindCharacterCustomizer();
  renderSvgOptions();
}

function renderSvgOptions() {
  const container = document.querySelector("#svgOptions");
  if (!container) return;
  const status = document.querySelector("#svgCatalogStatus");
  const ready = document.querySelector("#characterReady");
  if (!characterCatalogState.data) {
    container.replaceChildren();
    ready.disabled = true;
    status.textContent = characterCatalogState.error
      ? `Não foi possível carregar o catálogo: ${characterCatalogState.error}`
      : "Carregando opções de personalização…";
    return;
  }
  const data = characterCatalogState.data;
  const profile = state.characterPendingProfile;
  const sex = profile.sex === "female" ? "female" : "male";
  const gender = sex === "female" ? "feminino" : "masculino";
  const options = CharacterCatalog.characterOptions(data, profile);
  profile.character = options;
  const firstCustomization = state.characterEditMode === "initial" && !state.profileFirstCustomizationUsed;
  const ownedOutfits = state.inventory.characterOutfits || [];
  const sexContainer = document.querySelector("#sexOptions");
  if (sexContainer) {
    sexContainer.innerHTML = [["male", "Masculino"], ["female", "Feminino"]].map(([value, name]) => {
      const sampleProfile = { sex:value, character:CharacterCatalog.defaultOptions(data, value) };
      return `
        <button type="button" class="sex-option" data-sex="${value}" aria-pressed="${value === sex}"
          aria-label="Escolher ${name}">
          <span class="character-choice-preview character-choice-preview--head sex-option-preview" aria-hidden="true">
            ${avatarMarkup("neutral", true, sampleProfile, true)}
          </span>
          <span class="sex-option-name">${name}</span>
        </button>`;
    }).join("");
    sexContainer.querySelectorAll("[data-sex]").forEach(button => button.addEventListener("click", () => {
      if (button.dataset.sex === state.characterPendingProfile.sex) return;
      state.characterPendingProfile.sex = button.dataset.sex;
      state.characterPendingProfile.character = CharacterCatalog.defaultOptions(data, button.dataset.sex);
      state.profile = structuredClone(state.characterPendingProfile);
      renderSvgOptions();
    }));
  }
  const outfits = data.conjuntos.filter(outfit => outfit.genero === gender &&
    CharacterCatalog.canCustomizeOutfit(outfit, ownedOutfits, options.outfitId, firstCustomization));
  const skins = data.tons_de_pele;
  const hairs = data.cabelos.filter(hair => hair.genero === gender);
  const outfit = data.conjuntos.find(item => item.id === options.outfitId);
  const previewProfile = (key, value) => {
    const previewOptions = { ...options, [key]:value };
    if (key === "outfitId") {
      const selectedOutfit = data.conjuntos.find(item => item.id === value);
      const selectedShirt = selectedOutfit.variacoes_shirt?.find(item => item.item_id === selectedOutfit.itens.shirt);
      if (selectedShirt) previewOptions.shirtColor = selectedShirt.cor;
      else delete previewOptions.shirtColor;
    }
    return { ...profile, character:previewOptions };
  };
  const choiceButton = (key, label, value, name, previewType = "full", showName = true) => `
    <button type="button" class="character-choice${showName ? "" : " character-choice--visual-only"}" data-character-option="${key}" data-value="${escapeHtml(value)}"
      aria-pressed="${value === options[key]}" aria-label="${escapeHtml(`${label}: ${name}`)}">
      <span class="character-choice-preview${previewType === "head" ? " character-choice-preview--head" : ""}" aria-hidden="true">${avatarMarkup("neutral", true, previewProfile(key, value), true)}</span>
      ${showName ? `<span class="character-choice-name">${escapeHtml(name)}</span>` : ""}
    </button>`;
  const choiceGroup = (key, label, values, value, name, previewType = "full", showName = true) => `
    <section class="custom-section character-choice-section">
      <strong>${label}</strong>
      <div class="character-choice-grid">
        ${values.map(item => choiceButton(key, label, value(item), name(item), previewType, showName)).join("")}
      </div>
    </section>`;
  const colorChoiceGroup = (key, label, values, value, name, color) => `
    <section class="custom-section character-choice-section">
      <strong>${label}</strong>
      <div class="character-color-grid">
        ${values.map(item => `
          <button type="button" class="character-color-choice" data-character-option="${key}" data-value="${escapeHtml(value(item))}"
            aria-pressed="${value(item) === options[key]}" aria-label="${escapeHtml(`${label}: ${name(item)}`)}"
            title="${escapeHtml(name(item))}">
            <span class="character-color-swatch" style="--choice-color:${escapeHtml(color(item))}" aria-hidden="true"></span>
          </button>`).join("")}
      </div>
    </section>`;
  const outfitChoices = outfits.map(item => choiceButton("outfitId", "Roupa", item.id, item.nome, "full", false)).join("");
  const shirtVariants = outfit.variacoes_shirt || [];
  container.innerHTML = [
    colorChoiceGroup("skin", "Cor da pele", skins, item => item.slug, item => item.nome, item => item.hex),
    choiceGroup("hairStyleId", "Estilo de cabelo", hairs, item => item.estilo_id, item => item.nome, "head", false),
    colorChoiceGroup("hairColor", "Cor do cabelo", data.paleta_cabelo, item => item.slug, item => item.nome, item => item.hex),
    colorChoiceGroup("eyeColor", "Cor dos olhos", data.paleta_olhos,
      item => CharacterCatalog.eyeColorId(item), item => item.nome, item => item.hex),
    `<section class="custom-section character-choice-section"><strong>Escolha sua Roupa</strong>
      <div class="character-choice-grid">${outfitChoices}</div></section>`,
    shirtVariants.length > 1
      ? choiceGroup("shirtColor", "Cor da roupa", shirtVariants, item => item.cor, item => item.cor_nome, "full", false)
      : ""
  ].join("");
  ready.disabled = false;
  status.textContent = "Roupas pagas podem ser equipadas após a compra na loja. Tons de pele e cabelos ficam disponíveis para personalização.";
  container.querySelectorAll("button[data-character-option]").forEach(control => control.addEventListener("click", () => {
    const key = control.dataset.characterOption;
    options[key] = control.dataset.value;
    if (key === "outfitId") {
      const selectedOutfit = data.conjuntos.find(item => item.id === options.outfitId);
      const selectedShirt = selectedOutfit.variacoes_shirt?.find(item => item.item_id === selectedOutfit.itens.shirt);
      if (selectedShirt) options.shirtColor = selectedShirt.cor;
      else delete options.shirtColor;
    }
    profile.character = { ...options };
    state.profile = structuredClone(state.characterPendingProfile);
    renderSvgOptions();
  }));
  refreshCharacterPreview();
}

function bindCharacterCustomizer() {
  let pendingOperation;
  const finishCustomization = () => {
    state.characterEditing = false;
    delete state.characterPendingProfile.svgParts;
    state.profile = structuredClone(state.characterPendingProfile);
    const selectedOutfit = characterCatalogState.data?.conjuntos.find(item =>
      item.id === state.profile.character?.outfitId);
    if (state.characterEditMode === "initial" && selectedOutfit?.categoria === "estilo-geral") {
      state.inventory.characterOutfits ||= [];
      if (!state.inventory.characterOutfits.includes(selectedOutfit.id)) {
        state.inventory.characterOutfits.push(selectedOutfit.id);
        gameStorage.setItem("biblia_inventory", JSON.stringify(state.inventory));
      }
    }
    gameStorage.setItem("biblia_profile", JSON.stringify(state.profile));
    state.profileConfigured = true;
    gameStorage.setItem("biblia_profile_configured", "true");
    state.profileFirstCustomizationUsed = true;
    gameStorage.setItem("biblia_profile_free_used", "true");
    if (state.screen === "modeSelection") startGame();
    else if (state.screen === "district") renderDistrict();
    else renderLobby();
  };
  document.querySelector("#characterBack").addEventListener("click", () => {
    state.profile = structuredClone(state.characterOriginalProfile);
    state.characterEditing = false;
    renderLobby();
  });
  document.querySelector("#characterReady").addEventListener("click", async () => {
    let cost = 0;
    if (state.characterEditMode === "edit") {
      const original = state.characterOriginalProfile;
      const pending = state.characterPendingProfile;
      const oldOptions = CharacterCatalog.characterOptions(characterCatalogState.data, original);
      const newOptions = CharacterCatalog.characterOptions(characterCatalogState.data, pending);
      const changedCount = Number(original.sex !== pending.sex) +
        ["skin", "hairStyleId", "hairColor", "eyeColor"].filter(key => oldOptions[key] !== newOptions[key]).length;
      cost = changedCount * characterCustomizationCost;
      if (typeof cloud === "undefined" || !cloud.enabled) {
        if (cost > state.wallet) {
          document.querySelector(".character-panel").classList.add("account-error");
          showInsufficientBalance(document.querySelector("#characterBalanceMessage"));
          return;
        }
        state.wallet = Math.round((state.wallet - cost) * 100) / 100;
        gameStorage.setItem("biblia_wallet", state.wallet);
      }
    }
    if (typeof cloud !== "undefined" && cloud.enabled) {
      const panel = document.querySelector(".character-panel");
      const profile = structuredClone(state.characterPendingProfile);
      delete profile.svgParts;
      const fingerprint = JSON.stringify([state.characterRevision, profile, cost]);
      if (!pendingOperation || pendingOperation.fingerprint !== fingerprint) {
        pendingOperation = { id:crypto.randomUUID(), fingerprint };
      }
      panel.inert = true;
      const nav = document.querySelector(".top-nav");
      nav.inert = true;
      try {
        await cloud.saveCharacter(pendingOperation.id, state.characterRevision, profile, Math.round(cost * 100));
        const economy = await refreshCloudEconomy();
        state.characterPendingProfile = structuredClone(economy.profile);
        finishCustomization();
      } catch (error) {
        const message = document.querySelector("#characterBalanceMessage");
        message.textContent = error.message;
        message.hidden = false;
        panel.classList.add("account-error");
        console.error("Erro ao salvar personagem:", error);
      } finally {
        panel.inert = false;
        nav.inert = false;
      }
      return;
    }
    finishCustomization();
  });
}

function refreshCharacterPreview() {
  const preview = document.querySelector(".character-preview");
  if (preview) preview.innerHTML = avatarMarkup("neutral", false, state.characterPendingProfile || state.profile);
}

function editPlayerName() {
  showModal(`
    <h2>Seu nome de jogador</h2>
    <p>Esta identificação será usada no ranking.</p>
    <div class="player-name-field">
      <input id="modalPlayerName" maxlength="24" value="${escapeHtml(state.playerName)}" autocomplete="name" />
    </div>
    <div class="modal-actions">
      <button class="modal-secondary" id="cancelName">Cancelar</button>
      <button class="modal-primary" id="saveName">Salvar</button>
    </div>
  `);
  const input = document.querySelector("#modalPlayerName");
  input.focus();
  document.querySelector("#cancelName").addEventListener("click", closeModal);
  document.querySelector("#saveName").addEventListener("click", () => {
    const name = input.value.trim();
    if (name.length < 2) {
      input.classList.add("field-error");
      input.focus();
      return;
    }
    state.playerName = name;
    gameStorage.setItem("biblia_player", name);
    closeModal();
    renderLobby();
  });
}

function normalizeQuestionRecord(record, sectionNumber) {
  const expectedMode = questionSectionModes[sectionNumber - 1];
  if (!expectedMode || record.secao !== sectionNumber ||
      (record.testamento === 1 ? "AT" : "NT") !== modes.find(mode => mode.value === expectedMode).testament) {
    throw new Error(`A pergunta ${record.id || "(sem ID)"} não corresponde à seção ${sectionNumber}.`);
  }
  const options = ["A","B","C","D"].map(letter => record.opcoes[letter]);
  if (!record.id || typeof record.pergunta !== "string" || !record.pergunta.trim() ||
      options.some(option => typeof option !== "string" || !option.trim()) ||
      !["A","B","C","D"].includes(record.resposta) ||
      record.dicas?.certa?.letra !== record.resposta ||
      !["A","B","C","D"].includes(record.dicas?.errada?.letra) ||
      record.dicas.errada.letra === record.resposta ||
      !record.dicas.certa.personagem || !record.dicas.errada.personagem) {
    throw new Error(`A pergunta ${record.id || "(sem ID)"} tem campos ou dicas inválidos.`);
  }
  return {
    id:record.id,
    text:record.pergunta,
    options,
    correct:record.resposta,
    difficulty:record.dificuldade,
    difficultyName:record.dificuldade_nome,
    testament:record.testamento === 1 ? "AT" : "NT",
    section:record.secao,
    sectionName:record.secao_nome,
    book:questionBookAliases[record.livro] || record.livro,
    reference:record.referencia,
    explanation:record.explicacao,
    round:record.rodada,
    correlationType:record.tipo_correlacao,
    theme:record.tema,
    hints:{
      correct:{ name:record.dicas.certa.personagem, answer:record.dicas.certa.letra },
      incorrect:{ name:record.dicas.errada.personagem, answer:record.dicas.errada.letra }
    }
  };
}

function questionSectionsForMode(mode) {
  if (mode.value === "ALL") return questionBankFiles.map((_, index) => index + 1);
  if (mode.value === "AT") return [1,2,3,4,5];
  if (mode.value === "NT") return [6,7,8,9];
  const sectionNumber = questionSectionModes.indexOf(mode.value) + 1;
  if (!sectionNumber) throw new Error(`Não há banco de perguntas para o modo ${mode.value}.`);
  return [sectionNumber];
}

function loadQuestionSection(sectionNumber) {
  if (loadedQuestionSections.has(sectionNumber)) return Promise.resolve(loadedQuestionSections.get(sectionNumber));
  if (questionSectionLoads.has(sectionNumber)) return questionSectionLoads.get(sectionNumber);
  const file = questionBankFiles[sectionNumber - 1];
  if (!file) return Promise.reject(new Error(`Seção de perguntas inválida: ${sectionNumber}.`));
  const request = fetch(`banco-perguntas/${file}`)
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then(records => {
      if (!Array.isArray(records)) throw new Error("O arquivo não contém uma lista de perguntas.");
      const imported = records.map(record => normalizeQuestionRecord(record, sectionNumber));
      loadedQuestionSections.set(sectionNumber, imported);
      return imported;
    })
    .catch(error => {
      throw new Error(`Não foi possível carregar ${file}: ${error.message}`);
    })
    .finally(() => questionSectionLoads.delete(sectionNumber));
  questionSectionLoads.set(sectionNumber, request);
  return request;
}

async function loadQuestionBank(mode) {
  await Promise.all(questionSectionsForMode(mode).map(loadQuestionSection));
  questions = [...loadedQuestionSections.values()].flat();
}

function questionMatchesMode(question, mode) {
  if (mode.value === "ALL") return true;
  if (mode.books) return mode.books.includes(question.book);
  const section = modes.find(item => item.books?.includes(question.book));
  return section?.testament === mode.testament;
}

function shuffleQuestionOptions(question) {
  const correctIndex = "ABCD".indexOf(question.correct);
  const options = question.options.map((text, index) => ({
    text, originalLetter:"ABCD"[index], correct:index === correctIndex
  }));
  for (let index = options.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [options[index], options[swap]] = [options[swap], options[index]];
  }
  const remapLetter = letter => "ABCD"[options.findIndex(option => option.originalLetter === letter)];
  const hints = question.hints ? {
    correct:{ ...question.hints.correct, answer:remapLetter(question.hints.correct.answer) },
    incorrect:{ ...question.hints.incorrect, answer:remapLetter(question.hints.incorrect.answer) }
  } : undefined;
  return {
    ...question,
    options:options.map(option => option.text),
    correct:"ABCD"[options.findIndex(option => option.correct)],
    ...(hints ? { hints } : {})
  };
}

async function startGame(practice = false) {
  const mode = modes.find(item => item.value === state.mode);
  if (!mode || state.quizBankLoading) return;
  const screen = state.screen;
  const request = (state.quizBankRequest || 0) + 1;
  state.quizBankRequest = request;
  state.quizBankLoading = true;
  showModal(`
    <h2>Carregando perguntas</h2>
    <p>Estamos preparando as perguntas desta seção.</p>
    <div class="modal-actions"><button class="modal-secondary" id="cancelQuestionLoad">Cancelar</button></div>
  `);
  document.querySelector("#cancelQuestionLoad").addEventListener("click", () => {
    state.quizBankRequest++;
    state.quizBankLoading = false;
    closeModal();
  });
  try {
    await loadQuestionBank(mode);
  } catch (error) {
    console.error("Erro ao carregar banco de perguntas:", error);
    if (state.quizBankRequest === request) {
      showModal(`
        <h2>Não foi possível carregar as perguntas</h2>
        <p>${escapeHtml(error.message)}</p>
        <div class="modal-actions"><button class="modal-secondary" id="cancelQuestionRetry">Voltar</button><button class="modal-primary" id="retryQuestionLoad">Tentar novamente</button></div>
      `);
      document.querySelector("#cancelQuestionRetry").addEventListener("click", closeModal);
      document.querySelector("#retryQuestionLoad").addEventListener("click", () => {
        closeModal();
        startGame(practice);
      });
    }
    if (state.quizBankRequest === request) state.quizBankLoading = false;
    return;
  }
  if (state.quizBankRequest !== request || state.screen !== screen || state.mode !== mode.value) {
    if (state.quizBankRequest === request) state.quizBankLoading = false;
    return;
  }
  state.quizBankLoading = false;
  closeModal();
  const pools = questionLevelCounts.map((count, index) =>
    questions.filter(question => question.difficulty === index + 1 && questionMatchesMode(question, mode)));
  const missing = pools.map((pool, index) => pool.length < questionLevelCounts[index]
    ? `${questionLevelNames[index]}: ${pool.length}/${questionLevelCounts[index]}`
    : null).filter(Boolean);
  if (!practice && missing.length) {
    showModal(`
      <h2>Perguntas em preparação</h2>
      <p>${escapeHtml(mode.name)} ainda não tem perguntas suficientes em todos os níveis: ${missing.join(" · ")}.</p>
      <p>Você pode jogar em treino com o banco atual, sem ganhar troféu, enquanto as demais perguntas são preparadas.</p>
      <div class="modal-actions"><button class="modal-secondary" id="cancelPractice">Voltar</button><button class="modal-primary" id="startPractice">Jogar treino</button></div>
    `);
    document.querySelector("#cancelPractice").addEventListener("click", closeModal);
    document.querySelector("#startPractice").addEventListener("click", () => { closeModal(); startGame(true); });
    return;
  }
  if (typeof cloud !== "undefined" && cloud.enabled) {
    startCloudGame(practice);
    return;
  }
  state.quizSession = null;
  beginGame(practice, (practice ? buildGameQuestions() :
    pools.flatMap((pool, index) => samplePool(pool, questionLevelCounts[index]))).map(shuffleQuestionOptions));
}

async function startCloudGame(practice) {
  if (state.quizStarting) return;
  const mode = state.mode;
  const screen = state.screen;
  if (!state.quizPendingStart || state.quizPendingStart.mode !== mode || state.quizPendingStart.practice !== practice) {
    state.quizPendingStart = { id:crypto.randomUUID(), mode, practice };
  }
  const session = state.quizPendingStart.id;
  state.quizStarting = true;
  try {
    const result = await cloud.quizStart(session, mode, practice);
    if (state.screen !== screen || state.mode !== mode) return;
    if (!result || result.id !== session || result.position !== 0 || result.status !== "playing" ||
        !Array.isArray(result.questions) || result.questions.length !== 16 || new Set(result.questions).size !== 16) {
      throw new Error("O servidor retornou uma partida inválida. Atualize o aplicativo.");
    }
    const selected = result.questions.map(id => questions.find(question => question.id === id));
    if (selected.some(question => !question)) throw new Error("As perguntas do servidor não correspondem ao aplicativo. Atualize a página.");
    state.quizSession = session;
    state.quizPendingStart = null;
    beginGame(practice, selected.map(shuffleQuestionOptions));
  } catch (error) {
    console.error("Erro ao iniciar partida:", error);
    if (state.screen !== screen || state.mode !== mode) return;
    showModal(`<h2>Não foi possível iniciar</h2><p>${escapeHtml(error.message)}</p>
      <div class="modal-actions"><button class="modal-secondary" id="cancelCloudStart">Voltar</button><button class="modal-primary" id="retryCloudStart">Tentar novamente</button></div>`);
    document.querySelector("#cancelCloudStart").addEventListener("click", closeModal);
    document.querySelector("#retryCloudStart").addEventListener("click", () => { closeModal(); startGame(practice); });
  } finally {
    state.quizStarting = false;
  }
}

function beginGame(practice, selectedQuestions) {
  state.level = 0;
  state.score = 0;
  state.selected = null;
  state.confirmed = false;
  state.gameMode = state.mode;
  state.eliminationResult = null;
  state.eliminationResultQuestion = null;
  state.eliminationAnimationActive = false;
  gameStorage.setItem(getLastPlayedModeKey(), state.gameMode);
  state.trophyEligible = !practice;
  state.lifelines = { eliminate:true, hint:true, skips:[true, true, true] };
  state.questions = selectedQuestions;
  state.usedIds = new Set(state.questions.map(question => question.id));
  state.screen = "game";
  syncBackgroundMusicForScreen();
  renderLevelTransition();
  playTension();
}

function buildGameQuestions() {
  const selectedMode = modes.find(mode => mode.value === state.mode) || modes[0];
  const result = [];
  for (let difficulty = 1; difficulty <= 4; difficulty++) {
    let pool = questions.filter(question => question.difficulty === difficulty);
    if (selectedMode.value !== "ALL") {
      const filtered = pool.filter(question => selectedMode.testament === "AMBOS" || question.testament === "AMBOS" || question.testament === selectedMode.testament);
      if (selectedMode.books) {
        const byBook = filtered.filter(question => selectedMode.books.includes(question.book));
        if (byBook.length > 0) pool = byBook;
        else pool = filtered;
      } else {
        pool = filtered;
      }
    }
    if (pool.length === 0) pool = questions.filter(question => question.difficulty === difficulty);
    result.push(...samplePool(pool, difficulty === 4 ? 1 : 5));
  }
  return result;
}

function samplePool(pool, count) {
  const copy = [...pool];
  const chosen = [];
  while (copy.length && chosen.length < count) {
    const index = Math.floor(Math.random() * copy.length);
    chosen.push(copy.splice(index,1)[0]);
  }
  if (chosen.length < count) {
    const fallback = questions.filter(question => !chosen.includes(question));
    while (chosen.length < count && fallback.length) chosen.push(fallback.shift());
  }
  return chosen;
}

function currentQuestionValues() {
  return {
    correct: prizes[state.level],
    stop: state.level === 0 ? 0 : prizes[state.level - 1],
    wrong: state.level === 15 ? 0 : Math.floor(state.score / 2)
  };
}

function renderLevelTransition() {
  const announcement = levelAnnouncements[state.level];
  if (!announcement) {
    renderGame();
    return;
  }
  const levelName = questionLevelNames[Math.floor(state.level / 5)];
  const values = currentQuestionValues();
  const transitionLevel = state.level;
  state.confirmed = false;
  state.levelTransitionReady = false;
  clearQuestionTimer();
  app.innerHTML = `
    <main class="quiz-app">
      <header class="quiz-topbar">
        <button class="quiz-brand" id="quitGame" aria-label="BibliaPlay: voltar ao início"><span>${interfaceIcon("library")}</span> BibliaPlay</button>
        <button class="quiz-back" id="quizBack">← Início</button>
        <strong class="quiz-question-count">Nível ${Math.floor(state.level / 5) + 1} de 4</strong>
        <div class="quiz-talent">
          <strong>♛ ${state.score.toLocaleString("pt-BR")} talentos</strong>
          <div class="quiz-talent-values"><span>Próximo acerto <b>${values.correct.toLocaleString("pt-BR")}</b></span></div>
        </div>
        <button class="quiz-sound" id="quizSound" aria-label="Som">${state.sound ? "♪" : "×"}</button>
      </header>
      <section class="quiz-stage">
        <div class="quiz-main-grid">
          <article class="question-card is-transition">
            <div class="level-transition" role="status">
              <span class="question-category">NÍVEL ${Math.floor(state.level / 5) + 1}: ${levelName}</span>
              <h1>${escapeHtml(announcement.title)}</h1>
              <p>${escapeHtml(announcement.detail)}</p>
              <p class="level-transition-wait">A pergunta começará automaticamente após o áudio.</p>
            </div>
          </article>
        </div>
      </section>
    </main>
  `;
  document.querySelector("#quitGame").addEventListener("click", openQuitConfirmation);
  document.querySelector("#quizBack").addEventListener("click", openQuitConfirmation);
  document.querySelector("#quizSound").addEventListener("click", toggleSound);
  syncBackgroundMusicForScreen();
  playVoice(announcement.audio, () => completeLevelTransition(transitionLevel));
}

function completeLevelTransition(level) {
  if (state.screen !== "game" || state.level !== level ||
      !document.querySelector(".question-card.is-transition")) return;
  if (document.querySelector(".modal-backdrop")) {
    state.levelTransitionReady = true;
    return;
  }
  state.levelTransitionReady = false;
  renderGame();
}

function renderGame() {
  state.confirmed = false;
  state.levelTransitionReady = false;
  state.helpExpressionActive = false;
  state.confirmationExpressionActive = false;
  state.hintOpen = false;
  const question = state.questions[state.level];
  if (state.eliminationResultQuestion !== question) {
    state.eliminationResult = null;
    state.eliminationResultQuestion = null;
  }
  const levelNumber = state.level + 1;
  const values = currentQuestionValues();
  syncBackgroundMusicForScreen();
  app.innerHTML = `
    <main class="quiz-app">
      <header class="quiz-topbar">
        <button class="quiz-brand" id="quitGame" aria-label="BibliaPlay: voltar ao início"><span>${interfaceIcon("library")}</span> BibliaPlay</button>
        <button class="quiz-back" id="quizBack">← Início</button>
        <strong class="quiz-question-count">Pergunta ${levelNumber} de 16</strong>
        <div class="quiz-talent">
          <strong>♛ ${state.score.toLocaleString("pt-BR")} talentos</strong>
          <div class="quiz-talent-values">
            <span>Acertar <b>${values.correct.toLocaleString("pt-BR")}</b></span>
            <span>Parar <b>${values.stop.toLocaleString("pt-BR")}</b></span>
            <span>Errar <b>${values.wrong.toLocaleString("pt-BR")}</b></span>
          </div>
        </div>
        <button class="quiz-sound" id="quizSound" aria-label="Som">${state.sound ? "♪" : "×"}</button>
      </header>
      <section class="quiz-stage">
        <div class="quiz-main-grid">
          <article class="question-card">
            <div class="question-category">NÍVEL ${question.difficulty}: ${questionLevelNames[question.difficulty - 1]}</div>
            <h1>${escapeHtml(question.text)}</h1>
            <div class="options">
              ${question.options.map((option,index) => {
                const letter = ["A","B","C","D"][index];
                return `<button class="option" data-letter="${letter}">
                  <span class="option-letter">${letter}</span>
                  <span class="option-text">${escapeHtml(option)}</span>
                </button>`;
              }).join("")}
            </div>
            <div class="question-bottom-timer" id="questionBottomTimer" role="progressbar" aria-label="Tempo restante" aria-valuemin="0" aria-valuemax="30" aria-valuenow="30">
              <span id="questionBottomTimerFill"></span>
              <strong id="questionBottomTimerValue">30s</strong>
            </div>
          </article>
          <aside class="quiz-side-panel">
            <div class="quiz-character-area">
              <div class="quiz-side-character" aria-label="Seu personagem">
                ${avatarMarkup("neutral", true)}
              </div>
            </div>
            <div class="quiz-lifeline-area">
              <div class="lifelines" aria-label="Ajudas">
                ${state.lifelines.skips.map((available, index) => `<button class="lifeline" data-skip="${index}" ${!available || state.level === 15 ? "disabled" : ""}><span>»</span><small>Pulo ${index + 1}</small></button>`).join("")}
                <button class="lifeline" id="hintLifeline" ${!state.lifelines.hint || state.level === 15 ? "disabled" : ""}><span>⌛</span><small>Dica</small></button>
                ${state.eliminationResult !== null
                  ? `<button class="lifeline elimination-result" id="eliminateLifeline" disabled aria-label="Sorteio: ${state.eliminationResult} alternativas eliminadas"><span class="elimination-result-number">${state.eliminationResult}</span><small>Eliminar</small></button>`
                  : `<button class="lifeline" id="eliminateLifeline" ${!state.lifelines.eliminate ? "disabled" : ""}><span>◉</span><small>Eliminar</small></button>`}
              </div>
              <div class="quiz-character-feedback" id="characterFeedback" role="status"></div>
            </div>
            <div class="decision">
              <button class="stop-button" id="stopGame">Parar</button>
              <button class="confirm-button" id="confirmAnswer" disabled>Confirmar</button>
            </div>
          </aside>
        </div>
      </section>
    </main>
  `;
  bindGameEvents();
  startQuestionTimer();
  playTension();
}

function clearQuestionTimer() {
  if (state.timerId !== null) clearTimeout(state.timerId);
  state.timerId = null;
  state.timerCallback = null;
  state.timerTickAt = null;
}

function scheduleQuestionTick(callback, delay = 1000) {
  state.timerCallback = callback;
  state.timerTickAt = performance.now() + delay;
  state.timerId = setTimeout(() => {
    state.timerId = null;
    state.timerCallback = null;
    state.timerTickAt = null;
    callback();
  }, delay);
}

function pauseQuestionTimer() {
  if (state.timerId === null) return null;
  const paused = {
    callback: state.timerCallback,
    remaining: Math.max(0, state.timerTickAt - performance.now())
  };
  clearQuestionTimer();
  return paused;
}

function playTick() {
  if (!state.sound) return;
  const context = getAudioContext();
  if (!context) return;
  tone(920, 0.055, "square", 0.018);
}

function updateQuestionExpression() {
  const avatar = document.querySelector(".quiz-side-character .svg-avatar");
  const emotion = state.helpExpressionActive || state.confirmationExpressionActive || state.secondsLeft < 10 ? "worried" : "neutral";
  if (avatar && avatar.dataset.emotion !== emotion) avatar.outerHTML = avatarMarkup(emotion, true);
}

function updateQuestionTimer() {
  const urgent = state.secondsLeft < 10;
  const bottomTimer = document.querySelector("#questionBottomTimer");
  const bottomFill = document.querySelector("#questionBottomTimerFill");
  const bottomValue = document.querySelector("#questionBottomTimerValue");
  if (bottomTimer) {
    bottomTimer.className = `question-bottom-timer ${urgent ? "urgent" : "running"}`;
    bottomTimer.removeAttribute("aria-hidden");
    bottomTimer.setAttribute("aria-valuenow", String(state.secondsLeft));
  }
  if (bottomFill) bottomFill.style.width = `${(state.secondsLeft / 30) * 100}%`;
  if (bottomValue) bottomValue.textContent = `${state.secondsLeft}s`;
}

function maybePlayTimeWarning() {
  if (state.secondsLeft !== 15 || state.timeWarningPlayed) return;
  state.timeWarningPlayed = true;
  playVoice(8 + Math.floor(Math.random() * 7));
}

function resumeQuestionTimer() {
  clearQuestionTimer();
  if (state.confirmed) return;
  if (!document.querySelector("#questionBottomTimer")) return;
  updateQuestionTimer();
  updateQuestionExpression();
  const tick = () => {
    if (state.confirmed) return;
    state.secondsLeft -= 1;
    updateQuestionTimer();
    updateQuestionExpression();
    playTick();
    maybePlayTimeWarning();
    if (state.secondsLeft <= 0) {
      clearQuestionTimer();
      closeHint();
      closeModal();
      state.selected = null;
      state.confirmed = true;
      state.helpExpressionActive = false;
      state.profile.emotion = "sad";
      state.score = currentQuestionValues().wrong;
      const sideCharacter = document.querySelector(".quiz-side-character");
      if (sideCharacter) {
        sideCharacter.innerHTML = avatarMarkup("sad", true);
      }
      const feedback = document.querySelector("#characterFeedback");
      if (feedback) {
        feedback.className = "quiz-character-feedback wrong";
        feedback.innerHTML = "<strong>Tempo esgotado</strong><span>Resposta errada.</span>";
      }
      document.querySelectorAll(".option").forEach(option => option.disabled = true);
      if (typeof cloud !== "undefined" && cloud.enabled) {
        document.querySelectorAll(".quiz-app button").forEach(button => { button.disabled = true; });
      }
      playWrong();
      playVoice(20);
      setTimeout(() => endGame("WRONG"), 1800);
    } else {
      scheduleQuestionTick(tick);
    }
  };
  scheduleQuestionTick(tick);
}

function startQuestionTimer() {
  clearQuestionTimer();
  state.secondsLeft = 30;
  state.timeWarningPlayed = false;
  let wait = 5;
  const bottomTimer = document.querySelector("#questionBottomTimer");
  if (bottomTimer) {
    bottomTimer.classList.add("hidden");
    bottomTimer.setAttribute("aria-hidden", "true");
  }
  if (!bottomTimer) return;

  const countdownTick = () => {
    if (state.confirmed) return;
    state.secondsLeft -= 1;
    updateQuestionTimer();
    updateQuestionExpression();
    playTick();
    maybePlayTimeWarning();
    if (state.secondsLeft <= 0) {
      clearQuestionTimer();
      closeHint();
      closeModal();
      state.selected = null;
      state.confirmed = true;
      state.helpExpressionActive = false;
      state.profile.emotion = "sad";
      state.score = currentQuestionValues().wrong;
      document.querySelector(".quiz-side-character").innerHTML = avatarMarkup("sad", true);
      document.querySelectorAll(".option").forEach(option => option.disabled = true);
      if (typeof cloud !== "undefined" && cloud.enabled) {
        document.querySelectorAll(".quiz-app button").forEach(button => { button.disabled = true; });
      }
      const reference = document.querySelector(".reference");
      if (!reference) {
        const el = document.createElement("div");
        el.className = "reference";
        el.innerHTML = "<strong>Tempo esgotado</strong> — Nenhuma alternativa foi selecionada.";
        document.querySelector(".question-card")?.appendChild(el);
      }
      playWrong();
      playVoice(20);
      setTimeout(() => endGame("WRONG"), 1800);
    } else {
      scheduleQuestionTick(countdownTick);
    }
  };
  const waitTick = () => {
    wait -= 1;
    if (wait > 0) {
      scheduleQuestionTick(waitTick);
      return;
    }
    updateQuestionTimer();
    scheduleQuestionTick(countdownTick);
  };
  scheduleQuestionTick(waitTick);
}

function bindGameEvents() {
  document.querySelector(".quiz-app").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (state.hintOpen && button.id !== "closeHint") closeHint();
    if (state.confirmationExpressionActive && !button.closest(".answer-confirmation")) closeModal();
  }, true);
  document.querySelectorAll(".option").forEach(option => {
    option.addEventListener("click", () => {
      if (state.confirmed || option.classList.contains("eliminated")) return;
      document.querySelectorAll(".option").forEach(item => item.classList.remove("selected"));
      option.classList.add("selected");
      state.selected = option.dataset.letter;
      document.querySelector("#confirmAnswer").disabled = false;
      playClick();
    });
  });
  document.querySelector("#confirmAnswer").addEventListener("click", openConfirmation);
  document.querySelector("#stopGame").addEventListener("click", openStopConfirmation);
  document.querySelector("#quitGame").addEventListener("click", openQuitConfirmation);
  document.querySelector("#quizBack").addEventListener("click", openQuitConfirmation);
  document.querySelector("#eliminateLifeline").addEventListener("click", useEliminate);
  document.querySelector("#hintLifeline").addEventListener("click", useHint);
  document.querySelectorAll("[data-skip]").forEach(button => {
    button.addEventListener("click", () => useSkip(Number(button.dataset.skip)));
  });
  document.querySelector("#quizSound")?.addEventListener("click", toggleSound);
}

function showGameConfirmation({ label, title, detail = "", cancelId, cancelText, confirmId, confirmText, onCancel, onConfirm }) {
  const quizApp = document.querySelector(".quiz-app");
  if (quizApp?.classList) quizApp.classList.add("answer-confirming");
  const confirmation = document.createElement("div");
  confirmation.className = "answer-confirmation";
  confirmation.setAttribute("role", "group");
  confirmation.setAttribute("aria-label", label);
  confirmation.innerHTML = `
    <strong>${title}</strong>
    ${detail ? `<p>${detail}</p>` : ""}
    <div class="answer-confirmation-actions">
      <button type="button" class="modal-secondary" id="${cancelId}">${cancelText}</button>
      <button type="button" class="modal-primary" id="${confirmId}">${confirmText}</button>
    </div>
  `;
  document.querySelector(".quiz-lifeline-area").appendChild(confirmation);
  state.confirmationExpressionActive = true;
  updateQuestionExpression();
  document.querySelector(`#${cancelId}`).addEventListener("click", onCancel);
  document.querySelector(`#${confirmId}`).addEventListener("click", onConfirm);
}

function openConfirmation() {
  if (!state.selected || state.confirmed) return;
  showGameConfirmation({
    label:"Confirmação de resposta",
    title:"Confirma?",
    cancelId:"cancelConfirm",
    cancelText:"Não",
    confirmId:"answerNow",
    confirmText:"Sim",
    onCancel:closeModal,
    onConfirm() {
      closeModal();
      answerQuestion();
    }
  });
  playVoice(Math.random() < .5 ? 15 : 16);
}

function answerQuestion() {
  clearQuestionTimer();
  closeHint();
  const question = state.questions[state.level];
  state.confirmed = true;
  document.querySelectorAll(".lifeline").forEach(button => { button.disabled = true; });
  if (typeof cloud !== "undefined" && cloud.enabled) {
    document.querySelectorAll(".quiz-app button").forEach(button => { button.disabled = true; });
    submitCloudAnswer(question, state.selected);
    return;
  }
  applyAnswerResult(question, state.selected === question.correct);
}

async function submitCloudAnswer(question, selected, session = state.quizSession, position = state.level) {
  try {
    const result = await cloud.quizAnswer(session, position, question.options["ABCD".indexOf(selected)]);
    if (state.quizSession !== session || state.level !== position || (state.screen && state.screen !== "game")) return;
    if (!result || typeof result.correct !== "boolean" || !Number.isSafeInteger(result.balance) || result.balance < 0 ||
        result.correct !== (selected === question.correct) ||
        result.position !== position + Number(result.correct)) {
      throw new Error("A resposta do servidor não corresponde à partida. Atualize o aplicativo.");
    }
    state.wallet = result.balance / 100;
    applyAnswerResult(question, result.correct);
  } catch (error) {
    if (state.quizSession === session && state.level === position && (!state.screen || state.screen === "game")) {
      showCloudQuizError(error, () => submitCloudAnswer(question, selected, session, position));
    } else console.error("Erro ao confirmar resposta de partida encerrada:", error);
  }
}

function showCloudQuizError(error, retry) {
  console.error("Erro na partida:", error);
  showModal(`<h2>Não foi possível continuar</h2><p>${escapeHtml(error.message)}</p>
    <div class="modal-actions"><button class="modal-secondary" id="quitCloudQuiz">Sair da partida</button><button class="modal-primary" id="retryCloudQuiz">Tentar novamente</button></div>`);
  document.querySelector("#retryCloudQuiz").addEventListener("click", () => { closeModal(); retry(); });
  document.querySelector("#quitCloudQuiz").addEventListener("click", () => { closeModal(); quitCloudQuiz(); });
}

async function quitCloudQuiz() {
  try {
    await cloud.quizStop(state.quizSession);
    await refreshCloudEconomy();
    state.quizSession = null;
    state.screen = "lobby";
    state.level = 0;
    state.score = 0;
    state.selected = null;
    renderLobby();
  } catch (error) {
    showCloudQuizError(error, quitCloudQuiz);
  }
}

function applyAnswerResult(question, correct) {
  state.profile.emotion = correct ? "happy" : "sad";
  const sideCharacter = document.querySelector(".quiz-side-character");
  if (sideCharacter) {
    sideCharacter.innerHTML = avatarMarkup(state.profile.emotion, true);
  }
  document.querySelectorAll(".option").forEach(option => {
    option.disabled = true;
    if (option.dataset.letter === question.correct) option.classList.add("correct");
    if (option.dataset.letter === state.selected && !correct) option.classList.add("wrong");
  });
  const feedback = document.querySelector("#characterFeedback");
  if (feedback) {
    feedback.className = `quiz-character-feedback ${correct ? "correct" : "wrong"}`;
    feedback.innerHTML = `<strong>${correct ? "Resposta correta" : "Resposta incorreta"}</strong><span>${escapeHtml(question.reference)} — ${escapeHtml(question.explanation)}</span>`;
    feedback.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  if (correct) {
    playCorrect();
    playVoice(Math.random() < .5 ? 18 : 19);
  } else {
    playWrong();
    playVoice(5);
  }
  setTimeout(() => {
    if (!correct) {
      state.score = currentQuestionValues().wrong;
      endGame("WRONG");
    } else {
      const levelReward = prizes[state.level] - (prizes[state.level - 1] || 0);
      state.score = currentQuestionValues().correct;
      if (typeof cloud === "undefined" || !cloud.enabled) {
        state.wallet = Math.round((state.wallet + levelReward) * 100) / 100;
        gameStorage.setItem("biblia_wallet", state.wallet);
      }
      state.level += 1;
      if (state.level >= 16) endGame("WIN");
      else {
        state.selected = null;
        if (Object.hasOwn(levelAnnouncements, state.level)) renderLevelTransition();
        else renderGame();
      }
    }
  }, 2500);
}

function openStopConfirmation() {
  const values = currentQuestionValues();
  const guaranteed = values.stop;
  const talentLabel = amount => `${amount.toLocaleString("pt-BR")} ${amount === 1 ? "talento" : "talentos"}`;
  showGameConfirmation({
    label:"Confirmação para parar a partida",
    title:"Deseja parar?",
    detail:`Se parar = <strong>${talentLabel(guaranteed)}</strong><br>Se acertar = <strong>${talentLabel(values.correct)}</strong>`,
    cancelId:"cancelStop",
    cancelText:"Não",
    confirmId:"stopNow",
    confirmText:"Sim",
    onCancel() {
      closeModal();
    },
    onConfirm() {
      clearQuestionTimer();
      closeModal();
      state.score = guaranteed;
      endGame("STOP");
    }
  });
  playVoice(Math.random() < .5 ? 15 : 16);
}

function openQuitConfirmation() {
  clearQuestionTimer();
  showModal(`
    <h2>Voltar ao início?</h2>
    <p>Seu progresso desta partida será perdido.</p>
    <div class="modal-actions">
      <button class="modal-secondary" id="cancelQuit">Continuar jogando</button>
      <button class="modal-primary" id="quitToLobby">Voltar ao início</button>
    </div>
  `);
  document.querySelector("#cancelQuit").addEventListener("click", () => {
    closeModal();
    if (state.levelTransitionReady) {
      state.levelTransitionReady = false;
      renderGame();
    } else {
      resumeQuestionTimer();
    }
  });
  document.querySelector("#quitToLobby").addEventListener("click", () => {
    closeModal();
    if (typeof cloud !== "undefined" && cloud.enabled && state.quizSession) {
      quitCloudQuiz();
      return;
    }
    state.screen = "lobby";
    state.level = 0;
    state.score = 0;
    state.selected = null;
    state.levelTransitionReady = false;
    renderLobby();
  });
}

function useEliminate() {
  if (state.confirmed || state.eliminationAnimationActive || !state.lifelines.eliminate) return;
  playVoice(7);
  const question = state.questions[state.level];
  const timer = document.querySelector("#questionBottomTimer");
  const eliminateButton = document.querySelector("#eliminateLifeline");
  const confirmButton = document.querySelector("#confirmAnswer");
  const lifelines = document.querySelector(".quiz-side-panel .lifelines");
  const controls = [...document.querySelectorAll(".quiz-app button")];
  const disabledBeforeAnimation = new Map(controls.map(button => [button, button.disabled]));
  const weights = eliminationWeights[question.difficulty - 1];
  let draw = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
  const eliminations = weights.findIndex(weight => {
    draw -= weight;
    return draw < 0;
  });
  state.lifelines.eliminate = false;
  state.eliminationResult = eliminations;
  state.eliminationResultQuestion = question;
  eliminateButton.disabled = true;
  disabledBeforeAnimation.set(eliminateButton, true);
  const pausedTimer = pauseQuestionTimer();
  state.eliminationAnimationActive = true;
  state.helpExpressionActive = true;
  updateQuestionExpression();
  controls.forEach(button => { button.disabled = true; });
  const drawPanel = document.createElement("div");
  drawPanel.className = "elimination-draw is-drawing";
  drawPanel.setAttribute("role", "status");
  drawPanel.setAttribute("aria-label", "Sorteando quantas alternativas serão eliminadas.");
  drawPanel.innerHTML = `<div class="elimination-numbers" aria-hidden="true">
    ${[0, 1, 2, 3].map(number => `<span class="elimination-number" data-elimination-number="${number}">${number}</span>`).join("")}
  </div>`;
  lifelines.appendChild(drawPanel);
  const sameQuestion = () => !state.confirmed && state.questions[state.level] === question && document.querySelector("#questionBottomTimer") === timer;
  const finishAnimation = resumeTimer => {
    drawPanel.remove();
    controls.forEach(button => {
      button.disabled = disabledBeforeAnimation.get(button) || button.classList.contains("eliminated");
    });
    if (state.selected === null && confirmButton) confirmButton.disabled = true;
    if (resumeTimer) {
      eliminateButton.innerHTML = `<span class="elimination-result-number">${eliminations}</span><small>Eliminar</small>`;
      eliminateButton.classList.add("elimination-result");
      eliminateButton.setAttribute("aria-label", `Sorteio: ${eliminations} alternativas eliminadas`);
    }
    state.eliminationAnimationActive = false;
    state.helpExpressionActive = false;
    updateQuestionExpression();
    if (resumeTimer && pausedTimer) scheduleQuestionTick(pausedTimer.callback, pausedTimer.remaining);
  };
  setTimeout(() => {
    if (!sameQuestion()) {
      finishAnimation(false);
      return;
    }
    if (!drawPanel.isConnected) {
      finishAnimation(true);
      return;
    }
    drawPanel.querySelector(`[data-elimination-number="${eliminations}"]`).classList.add("chosen");
    drawPanel.classList.remove("is-drawing");
    drawPanel.classList.add("is-revealed");
    drawPanel.setAttribute("aria-label", eliminations === 0
      ? "Resultado: nenhuma alternativa será eliminada."
      : `Resultado: ${eliminations} ${eliminations === 1 ? "alternativa será eliminada." : "alternativas serão eliminadas."}`);
    const wrong = ["A","B","C","D"].filter(letter => letter !== question.correct);
    for (let i = wrong.length - 1; i > 0; i--) {
      const index = Math.floor(Math.random() * (i + 1));
      [wrong[i], wrong[index]] = [wrong[index], wrong[i]];
    }
    const removedOptions = wrong.slice(0, eliminations).map(letter => {
      const option = document.querySelector(`.option[data-letter="${letter}"]`);
      option.classList.add("eliminating");
      if (state.selected === letter) {
        option.classList.remove("selected");
        state.selected = null;
        disabledBeforeAnimation.set(confirmButton, true);
      }
      return option;
    });
    removedOptions.forEach(option => { option.disabled = true; });
    if (state.selected === null) confirmButton.disabled = true;
    setTimeout(() => {
      if (!sameQuestion()) {
        finishAnimation(false);
        return;
      }
      removedOptions.forEach(option => {
        option.classList.remove("eliminating");
        option.classList.add("eliminated");
      });
      setTimeout(() => finishAnimation(true), 1000);
    }, 650);
  }, 2000);
}

function closeHint() {
  if (!state.hintOpen) return;
  state.hintOpen = false;
  state.helpExpressionActive = false;
  const feedback = document.querySelector("#characterFeedback");
  feedback.className = "quiz-character-feedback";
  feedback.innerHTML = "";
  document.querySelector(".quiz-lifeline-area").classList.remove("hint-open");
  updateQuestionExpression();
}

function useHint() {
  if (state.confirmed || !state.lifelines.hint || state.level === 15) return;
  const question = state.questions[state.level];
  let characters;
  if (question.hints) {
    characters = [question.hints.correct, question.hints.incorrect];
  } else {
    const section = modes.find(mode => mode.books?.includes(question.book));
    if (!section?.hintCharacter) {
      showModal(`
        <h2>Dica indisponível</h2>
        <p>Não foi encontrada uma seção bíblica para o livro desta pergunta.</p>
        <div class="modal-actions"><button class="modal-primary" id="closeHintError">Continuar</button></div>
      `);
      document.querySelector("#closeHintError").addEventListener("click", closeModal);
      return;
    }
    const otherSections = modes.filter(mode => mode.hintCharacter && mode !== section);
    const otherSection = otherSections[Math.floor(Math.random() * otherSections.length)];
    const wrongOptions = ["A","B","C","D"].filter(letter => letter !== question.correct);
    const availableWrong = wrongOptions.filter(letter => !document.querySelector(`.option[data-letter="${letter}"]`).disabled);
    const choices = availableWrong.length ? availableWrong : wrongOptions;
    const wrongAnswer = choices[Math.floor(Math.random() * choices.length)];
    characters = [
      { name:section.hintCharacter.name, answer:question.correct },
      { name:otherSection.hintCharacter.name, answer:wrongAnswer }
    ];
  }
  let correctFirst = Math.random() < .5;
  if (typeof state.lastHintCorrectFirst === "boolean" && correctFirst === state.lastHintCorrectFirst) {
    correctFirst = !correctFirst;
  }
  state.lastHintCorrectFirst = correctFirst;
  if (!correctFirst) characters.reverse();
  state.lifelines.hint = false;
  document.querySelector("#hintLifeline").disabled = true;
  state.hintOpen = true;
  state.helpExpressionActive = true;
  updateQuestionExpression();
  const feedback = document.querySelector("#characterFeedback");
  feedback.className = "quiz-character-feedback hint";
  document.querySelector(".quiz-lifeline-area").classList.add("hint-open");
  feedback.innerHTML = `
    <div class="hint-characters">
      ${characters.map(character => `
        <div class="hint-character" data-answer="${character.answer}">
          <span class="hint-character-answer">Opção: <b>${character.answer}</b></span>
          <div class="hint-character-avatar" aria-hidden="true">${avatarMarkup("neutral", true, hintCharacterProfile(character))}</div>
          <strong>${escapeHtml(character.name)}</strong>
        </div>`).join("")}
    </div>
    <button class="hint-close" id="closeHint" type="button">Conclui</button>
  `;
  document.querySelector("#closeHint").addEventListener("click", closeHint);
  playVoice(22);
}

function useSkip(index) {
  if (state.confirmed || !state.lifelines.skips[index] || state.level === 15) return;
  if (typeof cloud !== "undefined" && cloud.enabled) {
    clearQuestionTimer();
    closeHint();
    state.confirmed = true;
    document.querySelectorAll(".quiz-app button").forEach(button => { button.disabled = true; });
    submitCloudSkip(index, state.questions[state.level].id);
    return;
  }
  let replacement;
  if (state.trophyEligible) {
    const mode = modes.find(item => item.value === state.gameMode);
    const difficulty = state.questions[state.level].difficulty;
    const pool = questions.filter(question => question.difficulty === difficulty && questionMatchesMode(question, mode) && !state.usedIds.has(question.id));
    if (!pool.length) {
      showModal('<h2>Não é possível pular</h2><p>Não há outra pergunta inédita desta seção e nível disponível.</p><div class="modal-actions"><button class="modal-primary" id="closeSkipError">Continuar</button></div>');
      document.querySelector("#closeSkipError").addEventListener("click", closeModal);
      return;
    }
    replacement = pool[Math.floor(Math.random() * pool.length)];
    state.usedIds.add(replacement.id);
  } else {
    const difficulty = state.questions[state.level].difficulty;
    let pool = questions.filter(question => question.difficulty === difficulty && !state.usedIds.has(question.id));
    if (!pool.length) pool = questions.filter(question => question.difficulty === difficulty);
    replacement = pool[Math.floor(Math.random()*pool.length)];
    state.usedIds.add(replacement.id);
  }
  state.lifelines.skips[index] = false;
  state.selected = null;
  state.questions[state.level] = shuffleQuestionOptions(replacement);
  renderGame();
  playClick();
  playVoice(21);
}

async function submitCloudSkip(index, previous, session = state.quizSession, position = state.level) {
  try {
    const result = await cloud.quizSkip(session, position, previous);
    if (state.quizSession !== session || state.level !== position || (state.screen && state.screen !== "game")) return;
    const replacement = questions.find(question => question.id === result.question);
    if (!replacement || state.usedIds.has(replacement.id) ||
        replacement.difficulty !== state.questions[state.level].difficulty) {
      throw new Error("A pergunta do servidor não corresponde ao aplicativo. Atualize a página.");
    }
    state.lifelines.skips[index] = false;
    state.selected = null;
    state.usedIds.add(replacement.id);
    state.questions[state.level] = shuffleQuestionOptions(replacement);
    renderGame();
    playClick();
    playVoice(21);
  } catch (error) {
    if (state.quizSession === session && state.level === position && (!state.screen || state.screen === "game")) {
      showCloudQuizError(error, () => submitCloudSkip(index, previous, session, position));
    } else console.error("Erro ao pular pergunta de partida encerrada:", error);
  }
}

function endGame(reason) {
  if (typeof cloud !== "undefined" && cloud.enabled && state.quizSession) {
    finishCloudGame(reason);
    return;
  }
  finishGame(reason);
}

async function finishCloudGame(reason) {
  if (state.quizEnding) return;
  state.quizEnding = true;
  try {
    if (reason !== "WIN") await cloud.quizStop(state.quizSession);
    await refreshCloudEconomy();
    state.quizSession = null;
    finishGame(reason);
  } catch (error) {
    showCloudQuizError(error, () => finishCloudGame(reason));
  } finally {
    state.quizEnding = false;
  }
}

function finishGame(reason) {
  clearQuestionTimer();
  state.screen = "result";
  syncBackgroundMusicForScreen();
  if (reason === "WIN") playVoice(6);
  const ranking = getPlayerAttempts();
  const finalScore = state.score;
  const mode = modes.find(item => item.value === state.gameMode);
  const expectedLevels = questionLevelCounts.flatMap((count, index) => Array(count).fill(index + 1));
  const trophyWon = reason === "WIN" && state.level === 16 && state.trophyEligible && mode &&
    state.questions.length === 16 && new Set(state.questions.map(question => question.id)).size === 16 &&
    state.questions.every((question, index) => question.difficulty === expectedLevels[index] && questionMatchesMode(question, mode));
  const victories = trophyWon
    ? (typeof cloud !== "undefined" && cloud.enabled ? getLibraryData().sectionWins[state.gameMode] : awardSectionVictory(state.gameMode))
    : null;
  gameStorage.setItem("biblia_wallet", state.wallet);
  ranking.push({
    name: state.playerName,
    score: finalScore,
    questions: state.level,
    modeName: mode?.name,
    practice: !state.trophyEligible,
    reason,
    date: new Date().toISOString()
  });
  ranking.sort((a,b) => new Date(b.date) - new Date(a.date));
  gameStorage.setItem(getPlayerAttemptKey(), JSON.stringify(ranking));
  const organizations = state.account?.organizations || null;
  const districtUsernames = organizations ||
    (typeof defaultDistrictUnits !== "undefined" ? defaultDistrictUnits : {});
  const districtPool = typeof cloud !== "undefined" && cloud.enabled &&
    typeof cloudRankingUsers !== "undefined" && cloudRankingUsers?.length
    ? cloudRankingUsers
    : (typeof demoRankingUsers !== "undefined" ? demoRankingUsers : []);
  const districtPositions = Object.fromEntries(["church","district","field"].map(key => {
    const members = districtPool.filter(user => user[key] === districtUsernames[key]).map(user => ({ ...user }));
    const currentScore = ranking.reduce((total, attempt) => total + (Number(attempt.score) || 0), 0);
    if (state.account?.username) {
      members.push({
        username: state.account.username,
        score: currentScore,
        current: true,
        ...districtUsernames
      });
    }
    members.sort((left, right) => right.score - left.score);
    const position = members.findIndex(user => user.current) + 1;
    return [key, position || null];
  }));
  const resultText = reason === "WIN"
    ? ["Você venceu!", "Uma vitória digna dos maiores mestres da Palavra."]
    : reason === "STOP"
      ? ["Você decidiu parar.", "Uma escolha segura pode ser também uma grande vitória."]
      : ["Você encontrou o fim.", "Continue estudando e volte para conquistar mais talentos."];
  const resultRows = ranking.slice(0,7).map((entry,index) => `
    <div class="result-row ${index === 0 ? "highlight" : ""}">
      <span>${index + 1}</span>
      <span class="result-avatar attempt-icon">${entry.reason === "WIN" ? "✓" : entry.reason === "STOP" ? "■" : "×"}</span>
      <strong>${formatAttemptDate(entry.date)}</strong>
      <small>${entry.questions || 0}/16 perguntas</small>
      <b>${entry.score.toLocaleString("pt-BR")} <i>♛</i></b>
    </div>`).join("");
  app.innerHTML = `
    <main class="result-app">
      ${topNavMarkup()}
      <section class="result-summary">
        <div class="result-player">
          <span class="result-avatar large" aria-label="Seu personagem">${avatarMarkup("neutral", true)}</span>
          <div>
            <strong>@${escapeHtml(state.account?.username || state.playerName)}</strong>
            <small>Igreja ${districtPositions.church ? `#${districtPositions.church}` : "—"} · Distrito ${districtPositions.district ? `#${districtPositions.district}` : "—"} · Campo ${districtPositions.field ? `#${districtPositions.field}` : "—"}</small>
          </div>
        </div>
        <div class="result-score">${finalScore.toLocaleString("pt-BR")} <small>pontos</small></div>
      </section>
      <section class="result-table">
        <header><strong>Resultado</strong></header>
        ${trophyWon ? `<p class="trophy-won">🏆 ${escapeHtml(mode.name)}: ${victories} ${victories === 1 ? "vitória conquistada" : "vitórias conquistadas"}!</p>` : ""}
        <div class="result-table-head"><span>Posição</span><span>Jogador</span><span>Progresso</span><span>Pontuação</span></div>
        ${resultRows}
        <div class="result-actions">
          <button class="modal-secondary" id="playAgain">Jogar novamente</button>
          <button class="modal-primary" id="resultHome">Voltar ao início</button>
        </div>
      </section>
    </main>
  `;
  bindTopNav();
  document.querySelector("#resultHome").addEventListener("click", () => {
    state.screen = "lobby";
    renderLobby();
  });
  document.querySelector("#playAgain").addEventListener("click", () => {
    state.screen = "lobby";
    state.level = 0;
    state.score = 0;
    state.selected = null;
    state.confirmed = false;
    renderModeSelection();
  });
}

function showModal(content) {
  const existing = document.querySelector(".modal-backdrop");
  if (existing) existing.remove();
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  if (document.querySelector(".top-nav")) backdrop.classList.add("below-navigation");
  backdrop.innerHTML = `<div class="modal">${content}</div>`;
  document.body.appendChild(backdrop);
}
function closeModal() {
  document.querySelector(".modal-backdrop")?.remove();
  document.querySelector(".answer-confirmation")?.remove();
  const quizApp = document.querySelector(".quiz-app");
  if (quizApp?.classList) quizApp.classList.remove("answer-confirming");
  if (state.confirmationExpressionActive) {
    state.confirmationExpressionActive = false;
    if (!state.confirmed) updateQuestionExpression();
  }
}

function openShop(tab = "character", category = "estilo-geral", selectedGender = null) {
  if (state.screen !== "shop") state.shopReturnScreen = state.screen;
  state.screen = "shop";
  const activeTab = tab === "books" || tab === "purchases" ? tab : "character";
  state.shopTab = activeTab;
  state.shopCategory = category;
  const libraryData = getLibraryData();
  const characterData = characterCatalogState.data;
  const activeCategory = characterData?.categorias.some(item => item.id === category)
    ? category : "estilo-geral";
  const profileGender = state.profile.sex === "female" ? "feminino" : "masculino";
  const gender = selectedGender === "feminino" || selectedGender === "masculino"
    ? selectedGender : profileGender;
  state.shopGender = gender;
  const ownedOutfitIds = new Set(state.inventory.characterOutfits || []);
  const currentOutfitId = state.profile.character?.outfitId;
  if (currentOutfitId) ownedOutfitIds.add(currentOutfitId);
  const products = activeTab === "books"
    ? bibleBooks.map(book => ({ ...book, type:"book", category:"books", icon:"▤" }))
    : activeTab === "purchases"
      ? characterData
        ? characterData.conjuntos.filter(outfit =>
          ownedOutfitIds.has(outfit.id) || CharacterCatalog.canUseOutfit(outfit, state.inventory.characterOutfits || []))
          .map(outfit => ({ ...outfit, type:"outfit", price:CharacterCatalog.outfitPrice(outfit) }))
        : []
    : characterData
      ? characterData.conjuntos.filter(outfit => outfit.genero === gender && outfit.categoria === activeCategory)
        .map(outfit => ({ ...outfit, type:"outfit", price:CharacterCatalog.outfitPrice(outfit) }))
      : [];
  const ownedProduct = product => product.type === "outfit"
    ? ownedOutfitIds.has(product.id) || CharacterCatalog.canUseOutfit(product, state.inventory.characterOutfits || [])
    : product.category === "books"
      ? libraryData.books.includes(product.id)
      : false;
  const categoryName = Object.fromEntries((characterData?.categorias || []).map(item => [item.id, item.nome]));
  const productPreview = outfit => {
    const previewSex = outfit.genero === "feminino" ? "female" : "male";
    const previewProfile = { sex:previewSex };
    previewProfile.character = CharacterCatalog.defaultOptions(characterData, previewSex);
    previewProfile.character.outfitId = outfit.id;
    return avatarMarkup("neutral", true, previewProfile);
  };
  app.innerHTML = `<main class="dashboard-app">
    ${topNavMarkup("shop")}
    <section class="navigation-page shop-modal">
      <div class="shop-heading">
        <div><span>Loja BibliaPlay</span></div>
        <div class="shop-heading-actions">
          <strong class="shop-wallet">♛ ${formatTalents(state.wallet)}</strong>
        </div>
      </div>
      <div class="shop-tabs" aria-label="Categorias da loja">
        ${[["character","Roupas"],["books","Livros"],["purchases","Minhas Compras"]].map(([value,label]) => `<button class="${activeTab === value ? "active" : ""}" data-shop-tab="${value}">${label}</button>`).join("")}
      </div>
      ${activeTab === "character" && characterData ? `<div class="shop-character-categories" aria-label="Categorias de roupas">
        ${characterData.categorias.map(item => `<button class="${item.id === activeCategory ? "active" : ""}" data-shop-category="${item.id}">${escapeHtml(item.nome)}</button>`).join("")}
      </div>` : ""}
      ${activeTab === "character" && characterData ? `<div class="shop-character-genders" aria-label="Gênero das roupas">
        ${[["masculino","Masculino"],["feminino","Feminino"]].map(([value,label]) =>
          `<button class="${value === gender ? "active" : ""}" data-shop-gender="${value}">${label}</button>`).join("")}
      </div>` : ""}
      ${activeTab === "character" && !characterData ? `<p class="svg-catalog-status" role="status">${characterCatalogState.error
        ? `Não foi possível carregar a loja de personagens: ${escapeHtml(characterCatalogState.error)}`
        : "Carregando os conjuntos de personagens…"}</p>` : ""}
      ${activeTab === "purchases" ? `<div class="shop-purchases-layout">
        <div class="character-preview">${avatarMarkup("neutral", false, state.profile)}</div>
        <section class="shop-purchases-list">
          <h2>Minhas Compras</h2>
          ${products.length ? `<div class="shop-purchased-grid">${products.map(product => {
            const owned = ownedProduct(product);
            const canEquip = product.genero === profileGender;
            const inUse = product.id === state.profile.character?.outfitId;
            return `<article class="shop-product">
              <div class="shop-product-preview">${productPreview(product)}</div>
              <div class="shop-product-info">
                <strong>${escapeHtml(product.nome)}</strong>
                <small>${escapeHtml(categoryName[product.categoria])} · ${product.genero === "feminino" ? "Feminino" : "Masculino"}</small>
              </div>
              <button class="shop-buy ${owned ? "owned" : ""}${inUse ? " in-use" : ""}" data-product="${product.id}" ${canEquip && !inUse ? "" : "disabled"}>Usar</button>
            </article>`;
          }).join("")}</div>` : `<p class="shop-purchases-empty">${characterData ? "Você ainda não comprou roupas." : "Carregando suas roupas…"}</p>`}
        </section>
      </div>` : `<div class="shop-grid">
        ${products.map(product=>{
          const owned = ownedProduct(product);
          const canAfford = state.wallet >= product.price;
          const locked = product.category === "books" && !bookSectionUnlocked(product);
          const actionLabel = product.type === "outfit"
            ? owned ? "Usar" : !canAfford ? `♛ ${formatTalents(product.price)} · saldo insuficiente` : `Comprar · ♛ ${formatTalents(product.price)}`
            : owned ? "LER" : locked ? `♛ ${formatTalents(product.price)} · Seção bloqueada`
              : !canAfford ? `♛ ${formatTalents(product.price)} · saldo insuficiente` : `♛ ${formatTalents(product.price)}`;
          const productName = product.type === "outfit" ? product.nome : product.name;
          const canEquip = product.type !== "outfit" || product.genero === profileGender;
          return `<article class="shop-product">
            ${product.type === "outfit" ? `<div class="shop-product-preview">${productPreview(product)}</div>` : `<span class="shop-icon">${product.icon}</span>`}
            <div class="shop-product-info">
              <strong>${escapeHtml(productName)}</strong>
              ${product.type === "outfit" ? `<small>${escapeHtml(categoryName[product.categoria])} · ${owned
                ? '<strong class="shop-purchased-label">COMPRADO</strong>'
                : product.genero === "feminino" ? "Feminino" : "Masculino"}</small>` : ""}
              ${product.type === "book" ? `<small>${owned
                ? '<strong class="shop-purchased-label">COMPRADO</strong>'
                : `${product.chapters} capítulos`}</small>` : ""}
              ${locked ? `<small>Desbloqueie ${escapeHtml(product.section)}</small>` : ""}
            </div>
            <button class="shop-buy ${owned ? "owned" : !canAfford && !locked ? "insufficient" : ""}" data-product="${product.id}" ${(locked && !owned) || (owned && product.type === "outfit" && !canEquip) ? "disabled" : ""}>${actionLabel}</button>
            <p class="insufficient-balance" role="alert" hidden></p>
          </article>`;
        }).join("")}
      </div>`}
    </section>
  </main>`;
  bindTopNav();
  document.querySelectorAll("[data-shop-tab]").forEach(button => button.addEventListener("click", () => openShop(button.dataset.shopTab, activeCategory, gender)));
  document.querySelectorAll("[data-shop-category]").forEach(button => button.addEventListener("click", () => openShop(activeTab, button.dataset.shopCategory, gender)));
  document.querySelectorAll("[data-shop-gender]").forEach(button => button.addEventListener("click", () => openShop(activeTab, activeCategory, button.dataset.shopGender)));
  document.querySelectorAll(".shop-buy").forEach(button => button.addEventListener("click", async () => {
    const product = products.find(item => item.id === button.dataset.product);
    if (!product) return;
    if (product.type === "book" && ownedProduct(product)) {
      await openStudyBook(product.id);
      return;
    }
    if (product.type === "outfit" && ownedProduct(product)) {
      if (product.genero !== profileGender) return;
      const profile = structuredClone(state.profile);
      const options = CharacterCatalog.characterOptions(characterData, profile);
      const outfit = characterData.conjuntos.find(item => item.id === product.id);
      options.outfitId = product.id;
      const shirt = outfit.variacoes_shirt?.find(item => item.item_id === outfit.itens.shirt);
      if (shirt) options.shirtColor = shirt.cor;
      else delete options.shirtColor;
      profile.character = options;
      if (typeof cloud !== "undefined" && cloud.enabled) {
        const shop = document.querySelector(".shop-modal");
        const nav = document.querySelector(".top-nav");
        shop.inert = true;
        nav.inert = true;
        button.dataset.characterOperation ||= crypto.randomUUID();
        try {
          await cloud.saveCharacter(button.dataset.characterOperation, state.characterRevision, profile, 0);
          await refreshCloudEconomy();
          if (shop.isConnected) openShop("purchases", activeCategory, profileGender);
        } catch (error) {
          if (shop.isConnected) {
            const message = button.closest(".shop-product").querySelector(".insufficient-balance");
            message.textContent = error.message;
            message.hidden = false;
          } else {
            showModal(`<h2>Não foi possível usar esta roupa</h2><p>${escapeHtml(error.message)}</p><div class="modal-actions"><button class="modal-primary" id="closeOutfitError">Entendi</button></div>`);
            document.querySelector("#closeOutfitError").addEventListener("click", closeModal);
          }
          console.error("Erro ao equipar roupa adquirida:", error);
        } finally {
          shop.inert = false;
          nav.inert = false;
        }
      } else {
        state.profile = profile;
        gameStorage.setItem("biblia_profile", JSON.stringify(state.profile));
        openShop("purchases", activeCategory, profileGender);
      }
      return;
    }
    if (product.category === "books" && !bookSectionUnlocked(product)) {
      const message = button.closest(".shop-product").querySelector(".insufficient-balance");
      message.textContent = `Desbloqueie ${product.section} para comprar este livro.`;
      message.hidden = false;
      return;
    }
    if (typeof cloud !== "undefined" && cloud.enabled) {
      const shop = document.querySelector(".shop-modal");
      const nav = document.querySelector(".top-nav");
      shop.inert = true;
      nav.inert = true;
      button.dataset.economyOperation ||= crypto.randomUUID();
      try {
        if (product.type === "outfit") {
          await cloud.purchaseCharacterOutfit(product.id, button.dataset.economyOperation, Math.round(product.price * 100));
        } else {
          await cloud.purchaseBook(product.id, button.dataset.economyOperation, Math.round(product.price * 100));
        }
        await refreshCloudEconomy();
        if (shop.isConnected) openShop(activeTab, activeCategory, gender);
      } catch (error) {
        if (shop.isConnected) {
          const message = button.closest(".shop-product").querySelector(".insufficient-balance");
          message.textContent = error.message;
          message.hidden = false;
        } else {
          showModal(`<h2>Não foi possível concluir a compra</h2><p>${escapeHtml(error.message)}</p><div class="modal-actions"><button class="modal-primary" id="closePurchaseError">Entendi</button></div>`);
          document.querySelector("#closePurchaseError").addEventListener("click", closeModal);
        }
        console.error("Erro ao concluir compra:", error);
      } finally {
        shop.inert = false;
        nav.inert = false;
      }
      return;
    }
    if (state.wallet < product.price) {
      showInsufficientBalance(button.closest(".shop-product").querySelector(".insufficient-balance"));
      return;
    }
    state.wallet = Math.round((state.wallet - product.price) * 100) / 100;
    if (product.type === "book") {
      libraryData.books.push(product.id);
      saveLibraryData(libraryData);
    } else if (product.type === "outfit") {
      state.inventory.characterOutfits ||= [];
      state.inventory.characterOutfits.push(product.id);
      gameStorage.setItem("biblia_inventory", JSON.stringify(state.inventory));
    } else {
      state.inventory[product.category] = state.inventory[product.category] || [];
      state.inventory[product.category].push(product.id);
      if (product.id === "hoodie-blue") state.profile.outfit = "azul";
      if (product.id === "hair-lilac") state.profile.hairColor = "#9B72B3";
      if (product.id === "skin-dark") state.profile.skin = "#59382D";
      state.profile.accessory = product.id;
      gameStorage.setItem("biblia_inventory", JSON.stringify(state.inventory));
      gameStorage.setItem("biblia_profile", JSON.stringify(state.profile));
    }
    gameStorage.setItem("biblia_wallet", state.wallet);
    openShop(tab, activeCategory, gender);
  }));
}

function getPlayerStorageKey(prefix) {
  const email = state.account?.email || state.playerName || "guest";
  return `${prefix}_${encodeURIComponent(email.toLowerCase())}`;
}

function getPlayerAttemptKey() {
  return getPlayerStorageKey("biblia_attempts");
}

function getLastPlayedModeKey() {
  return getPlayerStorageKey("biblia_last_played_mode");
}

function getPlayerAttempts() {
  try { return JSON.parse(gameStorage.getItem(getPlayerAttemptKey()) || "[]"); }
  catch { return []; }
}

function formatAttemptDate(dateValue) {
  if (!dateValue) return "Data não registrada";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Data não registrada";
  return date.toLocaleString("pt-BR", {
    day:"2-digit",
    month:"2-digit",
    year:"numeric",
    hour:"2-digit",
    minute:"2-digit"
  });
}
function toggleSound() {
  state.sound = !state.sound;
  gameStorage.setItem("biblia_sound", state.sound ? "on" : "off");
  const lobbyButton = document.querySelector("#soundToggle");
  if (lobbyButton) lobbyButton.textContent = state.sound ? "Som ligado" : "Som desligado";
  const quizButton = document.querySelector("#quizSound");
  if (quizButton) quizButton.textContent = state.sound ? "♪" : "×";
  if (state.sound) {
    playOpening();
    syncBackgroundMusicForScreen();
  } else {
    stopBackgroundMusic();
    stopVoicePlayback();
    if (document.querySelector(".question-card.is-transition")) {
      completeLevelTransition(state.level);
    }
  }
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[character]));
}

function getAudioContext() {
  if (!state.sound) return null;
  if (!state.audioContext) state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
  return state.audioContext;
}
let backgroundTrack = null;
let backgroundTrackName = null;
let voiceAudio = null;

function stopBackgroundMusic() {
  if (!backgroundTrack) return;
  backgroundTrack.pause();
  backgroundTrack.currentTime = 0;
  backgroundTrack = null;
  backgroundTrackName = null;
}

function syncBackgroundMusicForScreen() {
  const track = state.screen === "game" ? "Fundo-perguntas.mp3"
    : ["lobby", "modeSelection", "result"].includes(state.screen) ? "Fundo-1-jogo.mp3"
      : null;
  if (!state.sound || !track) {
    stopBackgroundMusic();
    return;
  }
  if (backgroundTrackName === track && backgroundTrack && !backgroundTrack.paused) return;
  stopBackgroundMusic();
  const audio = new Audio(`audio/${track}`);
  audio.loop = true;
  audio.volume = .14;
  audio.addEventListener("error", () => console.error(`Não foi possível carregar a trilha ${track}.`), { once:true });
  backgroundTrack = audio;
  backgroundTrackName = track;
  const playback = audio.play();
  if (playback && typeof playback.catch === "function") {
    playback.catch(error => {
      if (backgroundTrack === audio) console.warn(`A reprodução da trilha ${track} foi bloqueada:`, error);
    });
  }
}

function stopVoicePlayback() {
  if (voiceAudio) {
    voiceAudio.pause();
    voiceAudio.currentTime = 0;
    voiceAudio = null;
  }
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
}

function playVoice(number, onEnded = null) {
  if (!state.sound) {
    if (onEnded) onEnded();
    return;
  }
  stopVoicePlayback();
  const audio = new Audio(`audio/Som-${number}.mp3`);
  let completed = false;
  const finish = () => {
    if (completed || voiceAudio !== audio) return;
    completed = true;
    voiceAudio = null;
    if (onEnded) onEnded();
  };
  audio.addEventListener("ended", finish, { once:true });
  audio.addEventListener("error", () => {
    if (voiceAudio !== audio) return;
    console.error(`Não foi possível carregar o áudio Som-${number}.mp3.`);
    finish();
  }, { once:true });
  voiceAudio = audio;
  const playback = audio.play();
  if (playback && typeof playback.catch === "function") {
    playback.catch(error => {
      if (voiceAudio === audio) {
        console.error(`Não foi possível reproduzir Som-${number}.mp3:`, error);
        finish();
      }
    });
  }
}

function tone(frequency, duration, type="sine", volume=.05, delay=0) {
  const context = getAudioContext();
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, context.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + delay + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(context.currentTime + delay);
  oscillator.stop(context.currentTime + delay + duration);
}
function playClick() { tone(420,.08,"square",.025); }
function playOpening() { if (state.sound) { tone(220,.18,"sine",.04,0); tone(330,.18,"sine",.04,.16); tone(440,.28,"triangle",.04,.32); } }
function playTension() { if (state.sound) { tone(140,.12,"triangle",.018,0); tone(210,.12,"triangle",.018,.12); } }
function playCorrect() { tone(440,.18,"triangle",.055,0); tone(554,.18,"triangle",.055,.16); tone(659,.35,"triangle",.055,.32); }
function playWrong() { tone(180,.24,"sawtooth",.055,0); tone(120,.40,"sawtooth",.055,.22); }

document.addEventListener("DOMContentLoaded", () => {
  const unlockBackgroundMusic = () => {
    document.removeEventListener("pointerdown", unlockBackgroundMusic);
    document.removeEventListener("keydown", unlockBackgroundMusic);
    syncBackgroundMusicForScreen();
  };
  document.addEventListener("pointerdown", unlockBackgroundMusic);
  document.addEventListener("keydown", unlockBackgroundMusic);
  if (cloud.enabled) {
    startCloudSession();
    return;
  }
  if (!gameStorage.getItem("biblia_account")) {
    gameStorage.setItem("biblia_account", JSON.stringify(defaultAccount));
    gameStorage.setItem("biblia_player", defaultAccount.name);
    saveRegisteredUsername(defaultAccount.username, defaultAccount.email);
  }
  if (state.loggedIn) renderLobby();
  else renderAccountScreen("login");
}, { once:true });
