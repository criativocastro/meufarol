-- Meu Farol no Supabase.
-- ATENÇÃO: a carteira de talentos e o protocolo de desafios estão em desenvolvimento.
-- Não aplique esta versão até a integração do aplicativo e a migração estarem completas.
begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------- Tabelas

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z][a-z0-9._]{2,19}$'),
  full_name text not null check (char_length(full_name) between 1 and 24),
  birth date,
  sex text not null default 'male' check (sex in ('male', 'female')),
  church text check (char_length(church) <= 80),
  district text check (char_length(district) <= 80),
  field text check (char_length(field) <= 80),
  union_name text check (char_length(union_name) <= 80),
  score integer not null default 0 check (score >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.player_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1000000),
  revision bigint not null,
  updated_at timestamptz not null default now()
);

create table if not exists private.talent_wallets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  balance bigint not null default 0 check (balance between 0 and 2147483647)
);

create table if not exists private.talent_transactions (
  user_id uuid not null references auth.users (id) on delete cascade,
  operation_id uuid not null,
  amount bigint not null check (amount <> 0),
  reason text not null check (char_length(reason) between 1 and 80),
  balance_after bigint not null check (balance_after between 0 and 2147483647),
  created_at timestamptz not null default now(),
  primary key (user_id, operation_id)
);

create table if not exists private.migration_history (
  name text primary key,
  applied_at timestamptz not null default now()
);

create table if not exists private.book_catalogue (
  id text primary key,
  section text not null,
  price bigint not null check (price > 0),
  active boolean not null default true
);

create table if not exists private.purchased_sections (
  user_id uuid not null references auth.users (id) on delete cascade,
  section text not null,
  primary key (user_id, section)
);

create table if not exists private.purchased_books (
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null references private.book_catalogue (id),
  primary key (user_id, book_id)
);

create table if not exists private.purchase_requests (
  user_id uuid not null references auth.users (id) on delete cascade,
  operation_id uuid not null,
  reason text not null,
  primary key (user_id, operation_id)
);

create table if not exists private.master_logins (
  user_id uuid not null references auth.users (id) on delete cascade,
  login_id uuid not null,
  primary key (user_id, login_id)
);

create table if not exists private.character_defaults (
  sex text primary key check (sex in ('male', 'female')),
  selections jsonb not null,
  face text not null
);

create table if not exists private.character_hair_pairs (
  sex text not null check (sex in ('male', 'female')),
  front text not null,
  back text not null,
  primary key (sex, front)
);

create table if not exists private.character_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  profile jsonb not null,
  revision bigint not null check (revision > 0)
);

create table if not exists private.character_requests (
  user_id uuid not null references auth.users (id) on delete cascade,
  operation_id uuid not null,
  profile jsonb not null,
  revision bigint not null,
  expected_cost bigint not null,
  primary key (user_id, operation_id)
);

create table if not exists private.trophy_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null,
  wins integer not null default 0 check (wins >= 0),
  legacy_levels jsonb not null default '[]'::jsonb check (jsonb_typeof(legacy_levels) = 'array'),
  primary key (user_id, mode)
);

-- BEGIN GENERATED CHARACTER CATALOG
delete from private.character_hair_pairs;
insert into private.character_defaults (sex, selections, face) values ('male', '{"base":"","skin":"","hair-back":"","clothes":"","shirt":"Terno-1.svg","pants":"Calça-1.svg","shoes":"Sapato-1.svg","face":"Expressão-Homem-Normal.svg","nose":"Nariz-1.svg","mouth":"Boca-feliz.svg","hair-front":"Cabelo1.svg","accessories":"Óculo-1.svg"}'::jsonb, 'Expressão-Homem-Normal.svg') on conflict (sex) do update set selections = excluded.selections, face = excluded.face;
insert into private.character_defaults (sex, selections, face) values ('female', '{}'::jsonb, 'Expressão-Mulher-Feliz-1.svg') on conflict (sex) do update set selections = excluded.selections, face = excluded.face;
insert into private.character_hair_pairs (sex, front, back) values ('female', 'Cabelo-Mulher-Frente-1.svg', 'Cabelo-Mulher-Atrás1.svg');
-- END GENERATED CHARACTER CATALOG

create table if not exists private.quiz_questions (
  id text primary key,
  section text not null,
  difficulty integer not null check (difficulty between 1 and 4),
  text text not null,
  options jsonb not null,
  answer text not null,
  active boolean not null default true
);

create table if not exists private.quiz_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null,
  practice boolean not null,
  questions text[] not null,
  used_questions text[] not null,
  position integer not null default 0,
  status text not null default 'playing' check (status in ('playing', 'wrong', 'won', 'stopped')),
  skips integer not null default 0 check (skips between 0 and 3),
  created_at timestamptz not null default now()
);

create table if not exists private.quiz_answers (
  session_id uuid not null references private.quiz_sessions (id) on delete cascade,
  position integer not null,
  answer text not null,
  correct boolean not null,
  primary key (session_id, position)
);

create table if not exists private.quiz_skips (
  session_id uuid not null references private.quiz_sessions (id) on delete cascade,
  position integer not null,
  previous_question text not null,
  replacement_question text not null,
  primary key (session_id, position, previous_question)
);

-- BEGIN GENERATED QUIZ CATALOG
update private.quiz_questions set active = false;
insert into private.quiz_questions (id, section, difficulty, text, options, answer) values
  ('tzifsz', 'PENTATEUCH', 1, 'Quem construiu uma arca por ordem de Deus?', '["Moisés","Abraão","Noé","Josué"]'::jsonb, 'Noé'),
  ('nd43th', 'PENTATEUCH', 1, 'Quem liderou o povo de Israel na travessia do Mar Vermelho?', '["Josué","Moisés","Elias","Davi"]'::jsonb, 'Moisés'),
  ('qqjsdo', 'HISTORY', 1, 'Quem nasceu em Belém e se tornou rei de Israel?', '["Salomão","Sansão","Davi","Saul"]'::jsonb, 'Davi'),
  ('d7jadi', 'GOSPEL_ACTS', 1, 'Qual discípulo negou Jesus três vezes?', '["Tomé","Pedro","João","Mateus"]'::jsonb, 'Pedro'),
  ('k59bu7', 'GOSPEL_ACTS', 1, 'Quem batizou Jesus?', '["Pedro","Paulo","João Batista","João Evangelista"]'::jsonb, 'João Batista'),
  ('vca72r', 'GOSPEL_ACTS', 1, 'Em qual cidade nasceu Jesus?', '["Nazaré","Jerusalém","Belém","Jericó"]'::jsonb, 'Belém'),
  ('v069xm', 'GOSPEL_ACTS', 1, 'Quantos dias Jesus jejuou no deserto?', '["12","30","40","7"]'::jsonb, '40'),
  ('f1vl6o', 'PENTATEUCH', 1, 'Quem interpretou os sonhos do faraó?', '["Daniel","José","Moisés","Samuel"]'::jsonb, 'José'),
  ('imhoc1', 'HISTORY', 1, 'Qual profeta foi levado ao céu em uma carruagem de fogo?', '["Eliseu","Isaías","Elias","Jeremias"]'::jsonb, 'Elias'),
  ('sao6sd', 'PAULINE', 1, 'Quem escreveu a maior parte das cartas aos primeiros cristãos?', '["Paulo","Pedro","Lucas","Tiago"]'::jsonb, 'Paulo'),
  ('70zpv9', 'GOSPEL_ACTS', 1, 'Qual discípulo ficou conhecido como o ''dúbio''?', '["Bartolomeu","Tomé","Tiago","Pedro"]'::jsonb, 'Tomé'),
  ('605s8v', 'MAJOR', 1, 'Quem foi lançado na cova dos leões?', '["Daniel","José","Jeremias","Jonas"]'::jsonb, 'Daniel'),
  ('neovhs', 'HISTORY', 1, 'Quem venceu Golias?', '["Samuel","Davi","Saul","Jônatas"]'::jsonb, 'Davi'),
  ('euxdry', 'GOSPEL_ACTS', 2, 'Qual evangelho começa com a genealogia de Jesus?', '["Marcos","Lucas","Mateus","João"]'::jsonb, 'Mateus'),
  ('vyys5r', 'PENTATEUCH', 2, 'Quem teve seu nome mudado para Israel?', '["Esaú","Jacó","José","Isaac"]'::jsonb, 'Jacó'),
  ('cj3ayf', 'PENTATEUCH', 2, 'Qual líder hebreu ficou preso por sua interpretação de sonhos no Egito?', '["Moisés","Josué","José","Daniel"]'::jsonb, 'José'),
  ('rnep5i', 'HISTORY', 2, 'Qual profeta chamou fogo do céu no Monte Carmelo?', '["Isaías","Elias","Jeremias","Amós"]'::jsonb, 'Elias'),
  ('j0sf5x', 'GOSPEL_ACTS', 2, 'Quantos discípulos Jesus escolheu?', '["10","12","70","14"]'::jsonb, '12'),
  ('88cac5', 'MAJOR', 2, 'Quem escreveu o livro de Lamentações?', '["Isaías","Ezequiel","Jeremias","Daniel"]'::jsonb, 'Jeremias'),
  ('x9mytq', 'GOSPEL_ACTS', 2, 'Qual é o primeiro mandamento citado por Jesus?', '["Não matarás","Amarás o Senhor teu Deus","Não roubarás","Honra teu pai"]'::jsonb, 'Amarás o Senhor teu Deus'),
  ('v9t24i', 'PENTATEUCH', 2, 'Qual esposa de Abraão deu à luz a Isaque?', '["Rebeca","Sara","Raquel","Miriã"]'::jsonb, 'Sara'),
  ('cix4q', 'REVELATION', 2, 'Em qual ilha João escreveu Apocalipse?', '["Chipre","Patmos","Creta","Malta"]'::jsonb, 'Patmos'),
  ('nq1nj9', 'GOSPEL_ACTS', 2, 'Quem era o principal perseguidor dos cristãos antes da conversão?', '["Pedro","Saulo","Barnabé","Silas"]'::jsonb, 'Saulo'),
  ('hfyr1u', 'HISTORY', 2, 'Qual livro registra a queda das muralhas de Jericó?', '["Juízes","Josué","Jó","Êxodo"]'::jsonb, 'Josué'),
  ('v4ahxg', 'HISTORY', 2, 'Quem sucedeu Moisés como líder de Israel?', '["Calebe","Josué","Eleazar","Otniel"]'::jsonb, 'Josué'),
  ('r4i9am', 'POETRY', 3, 'Qual rei escreveu muitos dos Salmos?', '["Saul","Davi","Salomão","Ezequias"]'::jsonb, 'Davi'),
  ('pyht9z', 'PENTATEUCH', 3, 'Quem foi vendido pelos irmãos e tornou-se governador do Egito?', '["Benjamim","José","Judá","Rúben"]'::jsonb, 'José'),
  ('ogcgaa', 'MINOR', 3, 'Qual profeta casou-se com Gômer como símbolo da infidelidade de Israel?', '["Oseias","Amós","Joel","Jonas"]'::jsonb, 'Oseias'),
  ('pqol8a', 'MINOR', 3, 'Qual cidade foi o destino da missão de Jonas?', '["Tiro","Nínive","Damasco","Babilônia"]'::jsonb, 'Nínive'),
  ('s02dpz', 'GOSPEL_ACTS', 3, 'Qual era o nome romano da estrada por onde Paulo viajou até Damasco?', '["Via Ápia","Estrada Real","Estrada de Damasco","Via Egnácia"]'::jsonb, 'Estrada de Damasco'),
  ('d2suj2', 'MAJOR', 3, 'Qual profeta viu um vale cheio de ossos secos?', '["Ezequiel","Jeremias","Isaías","Daniel"]'::jsonb, 'Ezequiel'),
  ('qhkpc1', 'GOSPEL_ACTS', 3, 'Quem foi a primeira pessoa a ver Jesus ressuscitado segundo João?', '["Maria Madalena","Pedro","João","Maria, mãe de Jesus"]'::jsonb, 'Maria Madalena'),
  ('19yd45', 'MAJOR', 3, 'Qual rei babilônico viu os três jovens na fornalha?', '["Ciro","Nabucodonosor","Belsazar","Dario"]'::jsonb, 'Nabucodonosor'),
  ('u9rgx0', 'PAULINE', 3, 'Em qual epístola Paulo desenvolve a comparação entre a lei e a fé?', '["Romanos","Efésios","Filemom","Colossenses"]'::jsonb, 'Romanos'),
  ('19l67d', 'HISTORY', 3, 'Qual livro relata diretamente o retorno dos exilados com Zorobabel?', '["Esdras","Neemias","Ester","Josué"]'::jsonb, 'Esdras'),
  ('s7cpbt', 'REVELATION', 4, 'Qual dos quatro seres vivos não aparece em Apocalipse 4?', '["Leão","Touro","Homem","Dragão"]'::jsonb, 'Dragão'),
  ('rj1wfc', 'HISTORY', 4, 'Quem foi o sumo sacerdote que deu abrigo a Davi em Nobe?', '["Abiatar","Aimeleque","Eli","Zadoque"]'::jsonb, 'Aimeleque'),
  ('stjbay', 'GOSPEL_ACTS', 4, 'No cálice da Última Ceia, qual palavra não aparece no texto sinóptico sobre o sangue?', '["Aliança","Pacto","Nova aliança","Perdão"]'::jsonb, 'Perdão'),
  ('2yu6no', 'HISTORY', 4, 'Qual foi a principal obra de Neemias ao retornar a Jerusalém?', '["Reconstruir o templo","Reconstruir os muros","Reabrir a escola","Criar o sanedrim"]'::jsonb, 'Reconstruir os muros'),
  ('mmhayt', 'MAJOR', 4, 'Na visão de Daniel 7, qual animal representa o quarto reino?', '["Leão","Urso","Leopardo","Uma besta terrível"]'::jsonb, 'Uma besta terrível'),
  ('w2bo0g', 'GOSPEL_ACTS', 4, 'Qual discípulo era coletor de impostos antes de seguir Jesus?', '["Bartolomeu","Mateus","Simão","Tadeu"]'::jsonb, 'Mateus'),
  ('hkz2sh', 'PENTATEUCH', 4, 'Quem subiu ao monte Sinai pela segunda vez para receber novas tábuas?', '["Josué","Moisés","Arão","Calebe"]'::jsonb, 'Moisés'),
  ('eud64b', 'MINOR', 4, 'Qual profeta menor profetizou contra Edom?', '["Obadias","Miqueias","Ageu","Zacarias"]'::jsonb, 'Obadias'),
  ('n3z9p9', 'PAULINE', 4, 'Qual carta começa com a frase ''Paulo, chamado para ser apóstolo''?', '["Gálatas","Romanos","Efésios","Colossenses"]'::jsonb, 'Romanos'),
  ('kvsnfh', 'REVELATION', 4, 'Quantas igrejas recebem mensagens no início de Apocalipse?', '["5","7","12","4"]'::jsonb, '7'),
  ('35jzwd', 'GOSPEL_ACTS', 4, 'Qual era a cidade natal de Paulo?', '["Antioquia","Tarso","Éfeso","Corinto"]'::jsonb, 'Tarso'),
  ('gnhd02', 'PENTATEUCH', 4, 'Em Levítico, quem morreu queimado por oferecer fogo estranho?', '["Nadabe e Abiú","Coré e Datã","Eli e Hofni","Saul e Jônatas"]'::jsonb, 'Nadabe e Abiú'),
  ('2a4oof', 'GENERAL', 4, 'Qual livro é escrito como carta geral mas começa com um pedido de perseverança?', '["Tiago","Hebreus","2 Pedro","Judas"]'::jsonb, 'Hebreus'),
  ('v814xl', 'HISTORY', 4, 'Qual rei pediu sabedoria a Deus e recebeu mais riqueza e honra?', '["Davi","Salomão","Ezequias","Josias"]'::jsonb, 'Salomão'),
  ('1seo65', 'REVELATION', 4, 'Qual livro termina com a promessa de que Jesus voltará?', '["Apocalipse","Judas","Hebreus","1 João"]'::jsonb, 'Apocalipse'),
  ('z8ojxu', 'PENTATEUCH', 1, 'Qual foi o primeiro homem criado por Deus no relato de Gênesis?', '["Adão","Noé","Abraão","Jacó"]'::jsonb, 'Adão'),
  ('baraly', 'PENTATEUCH', 1, 'Qual mulher foi criada como companheira do primeiro homem?', '["Sara","Rebeca","Eva","Raquel"]'::jsonb, 'Eva'),
  ('ig8ddl', 'PENTATEUCH', 1, 'Em qual jardim viviam o primeiro homem e a primeira mulher?', '["Getsêmani","Éden","Carmelo","Betânia"]'::jsonb, 'Éden'),
  ('aqrbzw', 'PENTATEUCH', 1, 'Quem matou seu irmão Abel?', '["Sete","Caim","Isaque","Esaú"]'::jsonb, 'Caim'),
  ('sckf37', 'PENTATEUCH', 1, 'Qual sinal apareceu como lembrança da aliança após o dilúvio?', '["Uma estrela","Uma nuvem de fogo","O arco nas nuvens","Uma pomba dourada"]'::jsonb, 'O arco nas nuvens'),
  ('6cvjq2', 'PENTATEUCH', 1, 'Qual era o nome da esposa de Abraão que foi mãe de Isaque?', '["Sara","Lia","Raquel","Zípora"]'::jsonb, 'Sara'),
  ('k7h0so', 'PENTATEUCH', 1, 'Qual filho de Abraão e Sara nasceu na velhice deles?', '["Ismael","Isaque","Esaú","José"]'::jsonb, 'Isaque'),
  ('eesfrj', 'PENTATEUCH', 1, 'Qual era o nome do irmão gêmeo de Jacó?', '["Esaú","Judá","Benjamim","Arão"]'::jsonb, 'Esaú'),
  ('qnuns5', 'PENTATEUCH', 1, 'Que novo nome Jacó recebeu?', '["Israel","Moisés","Josué","Levi"]'::jsonb, 'Israel'),
  ('gnxaqb', 'PENTATEUCH', 1, 'Quem recebeu uma túnica especial de seu pai Jacó?', '["José","Caim","Noé","Arão"]'::jsonb, 'José'),
  ('8n9he8', 'PENTATEUCH', 1, 'Quem foi encontrado em um cesto no rio quando era bebê?', '["Samuel","Moisés","Davi","Isaque"]'::jsonb, 'Moisés'),
  ('lqciv', 'PENTATEUCH', 1, 'Quem era o irmão de Moisés e falou ao faraó com ele?', '["Arão","Josué","Calebe","Hur"]'::jsonb, 'Arão'),
  ('3cqvtk', 'PENTATEUCH', 1, 'De qual país Moisés conduziu os israelitas para fora?', '["Egito","Babilônia","Assíria","Roma"]'::jsonb, 'Egito'),
  ('n2hd2n', 'PENTATEUCH', 1, 'Em qual monte Moisés recebeu os mandamentos?', '["Sinai","Carmelo","Sião","Oliveiras"]'::jsonb, 'Sinai'),
  ('va5r4r', 'PENTATEUCH', 1, 'Como era chamado o alimento enviado ao povo no deserto?', '["Maná","Trigo","Mel","Uvas"]'::jsonb, 'Maná'),
  ('ypil56', 'PENTATEUCH', 1, 'Qual mar se abriu para a passagem dos israelitas?', '["Mar Vermelho","Mar Morto","Mar da Galileia","Mar Mediterrâneo"]'::jsonb, 'Mar Vermelho'),
  ('s6vouq', 'PENTATEUCH', 1, 'Que construção o povo fez enquanto Moisés estava no monte?', '["Um bezerro de ouro","Uma arca de madeira","Um templo de pedra","Uma torre de prata"]'::jsonb, 'Um bezerro de ouro'),
  ('uy0r6w', 'PENTATEUCH', 2, 'Qual era a profissão de Abel?', '["Pastor de ovelhas","Pescador","Oleiro","Carpinteiro"]'::jsonb, 'Pastor de ovelhas'),
  ('q3m63u', 'PENTATEUCH', 2, 'Qual ave voltou à arca com uma folha de oliveira?', '["Corvo","Pomba","Águia","Pardal"]'::jsonb, 'Pomba'),
  ('yhhjxm', 'PENTATEUCH', 2, 'Qual sobrinho acompanhou Abrão em sua partida?', '["Ló","Labão","Esaú","Ismael"]'::jsonb, 'Ló'),
  ('uuh3n4', 'PENTATEUCH', 2, 'Que nome recebeu o filho de Abraão com Hagar?', '["Ismael","Isaque","Jacó","José"]'::jsonb, 'Ismael'),
  ('b8s1r0', 'PENTATEUCH', 2, 'Quem era a esposa de Isaque?', '["Rebeca","Miriã","Sara","Hagar"]'::jsonb, 'Rebeca'),
  ('v56x5l', 'PENTATEUCH', 2, 'Qual irmão vendeu seu direito de primogenitura a Jacó?', '["Esaú","José","Levi","Judá"]'::jsonb, 'Esaú'),
  ('1h44ie', 'PENTATEUCH', 2, 'Quem era o pai de José e Benjamim?', '["Jacó","Ismael","Abraão","Arão"]'::jsonb, 'Jacó'),
  ('5vwhoh', 'PENTATEUCH', 2, 'Em qual país José interpretou os sonhos do faraó?', '["Egito","Canaã","Assíria","Babilônia"]'::jsonb, 'Egito'),
  ('m481ej', 'PENTATEUCH', 2, 'Qual era o nome da irmã de Moisés e Arão?', '["Miriã","Débora","Ester","Noemi"]'::jsonb, 'Miriã'),
  ('m2l1xl', 'PENTATEUCH', 2, 'De que maneira Deus apareceu a Moisés no monte Horebe?', '["Em uma sarça que ardia","Em um arco nas nuvens","Em uma coluna de pedra","Em um poço"]'::jsonb, 'Em uma sarça que ardia'),
  ('776jk1', 'PENTATEUCH', 2, 'Quem era o sogro de Moisés que lhe aconselhou a escolher auxiliares?', '["Jetro","Labão","Faraó","Potifar"]'::jsonb, 'Jetro'),
  ('feuul', 'PENTATEUCH', 2, 'Que construção portátil era usada como lugar de encontro e culto no deserto?', '["Tabernáculo","Torre de Babel","Palácio de Salomão","Muralha de Jericó"]'::jsonb, 'Tabernáculo'),
  ('23wjs6', 'PENTATEUCH', 2, 'Quem recebeu a missão de suceder Moisés como líder do povo?', '["Josué","Isaque","Arão","José"]'::jsonb, 'Josué'),
  ('3hq04c', 'PENTATEUCH', 2, 'Qual era o nome da esposa de Moisés, filha de Jetro?', '["Zípora","Sara","Lia","Rebeca"]'::jsonb, 'Zípora'),
  ('jilu30', 'PENTATEUCH', 2, 'Quantos espias foram enviados por Moisés para observar Canaã?', '["Doze","Dois","Sete","Quarenta"]'::jsonb, 'Doze'),
  ('lkk987', 'PENTATEUCH', 2, 'Quem eram os dois espias que encorajaram o povo a entrar na terra?', '["Josué e Calebe","Moisés e Arão","Davi e Jônatas","Elias e Eliseu"]'::jsonb, 'Josué e Calebe'),
  ('5zy0vw', 'PENTATEUCH', 3, 'Qual personagem recebeu de Deus a promessa de que teria descendentes numerosos?', '["Abrão","Faraó","Potifar","Balaão"]'::jsonb, 'Abrão'),
  ('u9gefd', 'PENTATEUCH', 3, 'Que nome recebeu a cidade onde as línguas foram confundidas?', '["Babel","Betel","Jericó","Hebrom"]'::jsonb, 'Babel'),
  ('ldafi1', 'PENTATEUCH', 3, 'Quem acolheu três visitantes perto dos carvalhais de Manre?', '["Abraão","Isaque","Noé","José"]'::jsonb, 'Abraão'),
  ('83h5zz', 'PENTATEUCH', 3, 'Que cidade foi destruída depois que Ló saiu dela?', '["Sodoma","Nínive","Belém","Jericó"]'::jsonb, 'Sodoma'),
  ('ktsw3c', 'PENTATEUCH', 3, 'Qual era o nome da mãe de Jacó e Esaú?', '["Rebeca","Sara","Raquel","Asenate"]'::jsonb, 'Rebeca'),
  ('qlyeg9', 'PENTATEUCH', 3, 'Como se chamava o pai de Lia e Raquel?', '["Labão","Jetro","Potifar","Faraó"]'::jsonb, 'Labão'),
  ('p96nlm', 'PENTATEUCH', 3, 'Qual filho de Jacó era irmão de José por parte de pai e mãe?', '["Benjamim","Rúben","Levi","Judá"]'::jsonb, 'Benjamim'),
  ('td28lt', 'PENTATEUCH', 3, 'Quem propôs que José fosse vendido aos ismaelitas?', '["Judá","Benjamim","Faraó","Isaque"]'::jsonb, 'Judá'),
  ('725vjv', 'PENTATEUCH', 3, 'Qual funcionário egípcio comprou José?', '["Potifar","Jetro","Labão","Abimeleque"]'::jsonb, 'Potifar'),
  ('fypmz1', 'PENTATEUCH', 3, 'Quantos anos de fartura foram anunciados nos sonhos do faraó?', '["Sete","Doze","Quarenta","Três"]'::jsonb, 'Sete'),
  ('3d8ewa', 'PENTATEUCH', 3, 'Qual irmão de José ficou no Egito enquanto os demais voltavam a Canaã?', '["Simeão","Benjamim","Judá","Rúben"]'::jsonb, 'Simeão'),
  ('b5xq5q', 'PENTATEUCH', 3, 'Que objeto foi colocado no saco de Benjamim por ordem de José?', '["Uma taça de prata","Um anel de ouro","Uma espada","Uma pedra preciosa"]'::jsonb, 'Uma taça de prata'),
  ('ch2z1d', 'PENTATEUCH', 3, 'Qual foi a primeira praga anunciada sobre o Egito?', '["As águas se tornaram sangue","Uma nuvem de gafanhotos","A escuridão por três dias","A morte dos primogênitos"]'::jsonb, 'As águas se tornaram sangue'),
  ('3i1of1', 'PENTATEUCH', 3, 'O que os israelitas colocaram nos umbrais de suas portas na primeira Páscoa?', '["Sangue do cordeiro","Azeite","Água do rio","Cinzas"]'::jsonb, 'Sangue do cordeiro'),
  ('uxyv9m', 'PENTATEUCH', 3, 'Quem sustentou os braços de Moisés junto com Hur na batalha contra Amaleque?', '["Arão","Josué","Jetro","Calebe"]'::jsonb, 'Arão'),
  ('f1q807', 'PENTATEUCH', 3, 'Qual tribo foi separada para o serviço ligado ao tabernáculo?', '["Levi","Judá","Benjamim","Dã"]'::jsonb, 'Levi'),
  ('epf5eu', 'PENTATEUCH', 3, 'Qual objeto Moisés levantou para que os feridos por serpentes olhassem?', '["Uma serpente de bronze","Uma lança de ouro","Uma vara de prata","Uma pedra branca"]'::jsonb, 'Uma serpente de bronze'),
  ('cx50fy', 'PENTATEUCH', 3, 'De qual monte Moisés viu a terra antes de morrer?', '["Nebo","Carmelo","Horebe","Tabor"]'::jsonb, 'Nebo'),
  ('568sac', 'PENTATEUCH', 4, 'Qual homem viveu 969 anos segundo a genealogia de Gênesis?', '["Matusalém","Enoque","Noé","Sete"]'::jsonb, 'Matusalém'),
  ('702fqq', 'PENTATEUCH', 4, 'Qual era o nome do pai de Noé?', '["Lameque","Enos","Cainã","Jafé"]'::jsonb, 'Lameque'),
  ('ehjc3a', 'PENTATEUCH', 4, 'Quais eram os três filhos de Noé mencionados no relato do dilúvio?', '["Sem, Cam e Jafé","Caim, Abel e Sete","Rúben, Simeão e Levi","Esaú, Jacó e José"]'::jsonb, 'Sem, Cam e Jafé'),
  ('fvekj9', 'PENTATEUCH', 4, 'Qual rei de Salém trouxe pão e vinho a Abrão?', '["Melquisedeque","Abimeleque","Balaque","Faraó"]'::jsonb, 'Melquisedeque'),
  ('yly10d', 'PENTATEUCH', 4, 'Qual era o nome da serva de Sara que deu à luz Ismael?', '["Hagar","Zilpa","Bila","Miriã"]'::jsonb, 'Hagar'),
  ('2ruwbi', 'PENTATEUCH', 4, 'Como se chamava a mãe de José e Benjamim?', '["Raquel","Lia","Rebeca","Sara"]'::jsonb, 'Raquel'),
  ('8hennd', 'PENTATEUCH', 4, 'Que nome José deu ao seu primeiro filho no Egito?', '["Manassés","Efraim","Gérson","Eleazar"]'::jsonb, 'Manassés'),
  ('mryu8t', 'PENTATEUCH', 4, 'Qual era o nome do segundo filho de José no Egito?', '["Efraim","Manassés","Levi","Gade"]'::jsonb, 'Efraim'),
  ('h7aha8', 'PENTATEUCH', 4, 'Qual região do Egito foi dada à família de José para morar?', '["Gósen","Midiã","Moabe","Edom"]'::jsonb, 'Gósen'),
  ('uuax2d', 'PENTATEUCH', 4, 'Qual era o nome da mãe de Moisés?', '["Joquebede","Miriã","Débora","Rute"]'::jsonb, 'Joquebede'),
  ('kx05zg', 'PENTATEUCH', 4, 'Qual artesão foi chamado para trabalhar na construção do tabernáculo?', '["Bezalel","Sansão","Neemias","Esdras"]'::jsonb, 'Bezalel'),
  ('6mu1d8', 'PENTATEUCH', 4, 'Quem ajudou Bezalel na obra do tabernáculo?', '["Aoliabe","Mardoqueu","Natã","Joabe"]'::jsonb, 'Aoliabe'),
  ('d6egkg', 'PENTATEUCH', 4, 'Qual líder foi engolido pela terra após se rebelar contra Moisés?', '["Corá","Balaão","Jetro","Calebe"]'::jsonb, 'Corá'),
  ('yw30nv', 'PENTATEUCH', 4, 'Qual sacerdote morreu no monte Hor?', '["Arão","Samuel","Eli","Zadoque"]'::jsonb, 'Arão'),
  ('vfkya8', 'PENTATEUCH', 4, 'Que filho de Arão recebeu as vestes sacerdotais no monte Hor?', '["Eleazar","Nadabe","Abiú","Samuel"]'::jsonb, 'Eleazar'),
  ('xbxuvx', 'PENTATEUCH', 4, 'Qual rei mandou chamar Balaão para amaldiçoar Israel?', '["Balaque","Davi","Ciro","Saul"]'::jsonb, 'Balaque'),
  ('82afsb', 'PENTATEUCH', 4, 'Que animal falou com Balaão durante a viagem?', '["Uma jumenta","Um camelo","Um cavalo","Uma ovelha"]'::jsonb, 'Uma jumenta')
on conflict (id) do update set section = excluded.section, difficulty = excluded.difficulty, text = excluded.text, options = excluded.options, answer = excluded.answer, active = true;
-- END GENERATED QUIZ CATALOG

update private.book_catalogue set active = false;
insert into private.book_catalogue (id, section, price) values
  ('book-i595b7', 'PENTATEUCH', 5000), ('book-359f2k', 'PENTATEUCH', 4000),
  ('book-w3p9lb', 'PENTATEUCH', 2700), ('book-dm0tym', 'PENTATEUCH', 3600),
  ('book-5h5l1x', 'PENTATEUCH', 3400), ('book-16q3pe', 'HISTORY', 2400),
  ('book-y366ii', 'HISTORY', 2100), ('book-1iuj8', 'HISTORY', 400),
  ('book-50bkwc', 'HISTORY', 3100), ('book-xty1yj', 'HISTORY', 2400),
  ('book-nqbeq4', 'HISTORY', 2200), ('book-o7d14b', 'HISTORY', 2500),
  ('book-ma8noc', 'HISTORY', 2900), ('book-pj8mgt', 'HISTORY', 3600),
  ('book-yh6j2m', 'HISTORY', 1000), ('book-d8vwlg', 'HISTORY', 1300),
  ('book-141oyb', 'HISTORY', 1000), ('book-1yh', 'POETRY', 4200),
  ('book-u723jh', 'POETRY', 15000), ('book-q5ak4d', 'POETRY', 3100),
  ('book-qxvxj1', 'POETRY', 1200), ('book-pkf4t', 'POETRY', 800),
  ('book-ynqf2w', 'MAJOR', 6600), ('book-mox4ys', 'MAJOR', 5200),
  ('book-so72p6', 'MAJOR', 500), ('book-6ls3k4', 'MAJOR', 4800),
  ('book-xqeta7', 'MAJOR', 1200), ('book-vtguna', 'MINOR', 1400),
  ('book-1dlu4', 'MINOR', 300), ('book-17wvg', 'MINOR', 900),
  ('book-1zet7', 'MINOR', 100), ('book-16pzff', 'MINOR', 400),
  ('book-jt2pmy', 'MINOR', 700), ('book-1fvsb', 'MINOR', 300),
  ('book-1f1c7d', 'MINOR', 300), ('book-mt2t4i', 'MINOR', 300),
  ('book-17p12', 'MINOR', 200), ('book-hg4pvy', 'MINOR', 1400),
  ('book-3vxo0i', 'MINOR', 400), ('book-x16vst', 'GOSPEL_ACTS', 2800),
  ('book-x187ef', 'GOSPEL_ACTS', 1600), ('book-17x6do', 'GOSPEL_ACTS', 2400),
  ('book-1doup', 'GOSPEL_ACTS', 2100), ('book-17ywn', 'GOSPEL_ACTS', 2800),
  ('book-kprssf', 'PAULINE', 1600), ('book-2z1apd', 'PAULINE', 1600),
  ('book-qqtlu6', 'PAULINE', 1300), ('book-duof6f', 'PAULINE', 600),
  ('book-si1oe', 'PAULINE', 600), ('book-734fco', 'PAULINE', 400),
  ('book-2e6zex', 'PAULINE', 400), ('book-rpv5os', 'PAULINE', 500),
  ('book-5c518r', 'PAULINE', 300), ('book-vqqwno', 'PAULINE', 600),
  ('book-1umvv9', 'PAULINE', 400), ('book-1jvm8', 'PAULINE', 300),
  ('book-de1ypb', 'PAULINE', 100), ('book-ubptai', 'GENERAL', 1300),
  ('book-1c3txw', 'GENERAL', 500), ('book-pblfwd', 'GENERAL', 500),
  ('book-v14buq', 'GENERAL', 300), ('book-nq6l5s', 'GENERAL', 500),
  ('book-o787jz', 'GENERAL', 100), ('book-oo9ty6', 'GENERAL', 100),
  ('book-16tlxn', 'GENERAL', 100), ('book-4f0493', 'REVELATION', 2200)
on conflict (id) do update set section = excluded.section, price = excluded.price, active = true;

create table if not exists public.challenge_wallets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  balance integer not null default 100000 check (balance >= 0)
);

create table if not exists public.challenge_rooms (
  code text primary key,
  host uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('custom', 'section')),
  fee integer not null check (fee between 0 and 10000),
  capacity integer not null,
  questions jsonb not null,
  started_at bigint,
  settled boolean not null default false,
  cancelled boolean not null default false,
  awards jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.challenge_players (
  code text not null references public.challenge_rooms (code) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  avatar jsonb,
  ready boolean not null default false,
  answers jsonb not null default '{}',
  last_seen bigint not null default 0,
  primary key (code, user_id)
);

create table if not exists private.challenge_requests (
  user_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid not null,
  room_code text not null references public.challenge_rooms (code) on delete cascade,
  input jsonb not null,
  primary key (user_id, request_id)
);

create table if not exists private.cancelled_challenge_requests (
  user_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid not null,
  primary key (user_id, request_id)
);

create index if not exists challenge_players_user on public.challenge_players (user_id);

-- ---------------------------------------------------------------- Permissões

alter table public.profiles enable row level security;
alter table public.player_saves enable row level security;
alter table public.challenge_wallets enable row level security;
alter table public.challenge_rooms enable row level security;
alter table public.challenge_players enable row level security;

revoke all on public.profiles, public.player_saves, public.challenge_wallets,
  public.challenge_rooms, public.challenge_players from anon, authenticated;
revoke all on private.talent_wallets, private.talent_transactions, private.migration_history,
  private.challenge_requests, private.cancelled_challenge_requests, private.book_catalogue, private.purchased_sections,
  private.purchased_books, private.purchase_requests, private.master_logins, private.quiz_questions, private.quiz_sessions,
  private.quiz_answers, private.quiz_skips, private.character_defaults, private.character_hair_pairs,
  private.character_profiles, private.character_requests, private.trophy_progress from public, anon, authenticated;

grant select on public.profiles, public.player_saves to authenticated;
grant update (full_name, birth, sex, church, district, field, union_name) on public.profiles to authenticated;

drop policy if exists "perfil proprio: leitura" on public.profiles;
create policy "perfil proprio: leitura" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "perfil proprio: edicao" on public.profiles;
create policy "perfil proprio: edicao" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "progresso proprio: leitura" on public.player_saves;
create policy "progresso proprio: leitura" on public.player_saves
  for select to authenticated using (user_id = (select auth.uid()));

-- As tabelas de salas não têm políticas: só as funções abaixo as acessam,
-- para que as respostas corretas e os créditos nunca fiquem expostos.

-- ---------------------------------------------------------------- Contas

create or replace function private.create_profile(p_id uuid, p_meta jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, full_name, birth, sex, church, district, field, union_name)
  values (
    p_id,
    coalesce(nullif(lower(trim(p_meta->>'username')), ''), 'jogador_' || substr(replace(p_id::text, '-', ''), 21, 12)),
    coalesce(nullif(left(trim(p_meta->>'full_name'), 24), ''), 'Jogador'),
    nullif(p_meta->>'birth', '')::date,
    coalesce(nullif(p_meta->>'sex', ''), 'male'),
    nullif(p_meta->>'church', ''),
    nullif(p_meta->>'district', ''),
    nullif(p_meta->>'field', ''),
    nullif(p_meta->>'union_name', '')
  )
  on conflict (id) do nothing;
end $$;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.create_profile(new.id, coalesce(new.raw_user_meta_data, '{}'::jsonb));
  return new;
end $$;

drop trigger if exists meu_farol_new_user on auth.users;
create trigger meu_farol_new_user after insert on auth.users
  for each row execute function private.handle_new_user();

-- Usuários que já existiam no projeto também recebem um perfil.
select private.create_profile(u.id, '{}'::jsonb) from auth.users u
  where not exists (select 1 from public.profiles p where p.id = u.id);

create or replace function public.username_available(p_username text)
returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where username = lower(trim(p_username)));
$$;

-- ---------------------------------------------------------------- Progresso e ranking

create or replace function private.apply_talent_transaction(
  p_user uuid, p_operation uuid, p_amount bigint, p_reason text
)
returns bigint language plpgsql set search_path = '' as $$
declare
  v_balance bigint;
  v_existing private.talent_transactions;
begin
  if p_user is null or p_operation is null or p_amount is null or p_amount = 0
     or p_amount not between -2147483647 and 2147483647
     or p_reason is null or char_length(p_reason) not between 1 and 80 then
    raise exception 'Operação de talentos inválida.';
  end if;

  insert into private.talent_wallets (user_id) values (p_user) on conflict (user_id) do nothing;
  select balance into v_balance from private.talent_wallets where user_id = p_user for update;
  select * into v_existing from private.talent_transactions
    where user_id = p_user and operation_id = p_operation;
  if found then
    if v_existing.amount <> p_amount or v_existing.reason <> p_reason then
      raise exception 'Operação de talentos duplicada com dados diferentes.';
    end if;
    return v_balance;
  end if;
  if v_balance + p_amount < 0 then
    raise exception 'Talentos insuficientes.';
  end if;
  if v_balance + p_amount > 2147483647 then
    raise exception 'Limite de talentos excedido.';
  end if;
  v_balance := v_balance + p_amount;
  update private.talent_wallets set balance = v_balance where user_id = p_user;
  insert into private.talent_transactions (user_id, operation_id, amount, reason, balance_after)
    values (p_user, p_operation, p_amount, p_reason, v_balance);
  return v_balance;
end $$;

create or replace function public.talent_balance()
returns bigint language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para consultar os talentos.';
  end if;
  return coalesce((select balance from private.talent_wallets where user_id = auth.uid()), 0);
end $$;

create or replace function private.require_talent_economy()
returns uuid language plpgsql stable set search_path = '' as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Entre na sua conta para usar talentos.';
  end if;
  if not exists (select 1 from private.migration_history where name = '20261225_reset_test_economy') then
    raise exception 'A economia de talentos está indisponível até a migração ser concluída.';
  end if;
  return v_user;
end $$;

create or replace function private.lock_talent_wallet(p_user uuid)
returns bigint language plpgsql set search_path = '' as $$
declare
  v_balance bigint;
begin
  insert into private.talent_wallets (user_id) values (p_user) on conflict (user_id) do nothing;
  select balance into v_balance from private.talent_wallets where user_id = p_user for update;
  return v_balance;
end $$;

create or replace function public.talent_login()
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_balance bigint;
  v_login text := auth.jwt()->>'session_id';
begin
  v_balance := private.lock_talent_wallet(v_user);
  if exists (select 1 from auth.users where id = v_user
      and lower(email) = 'weverton.castro@live.com' and email_confirmed_at is not null) then
    if coalesce(v_login, '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Sessão de login inválida.';
    end if;
    insert into private.master_logins (user_id, login_id) values (v_user, v_login::uuid)
      on conflict (user_id, login_id) do nothing;
    if found and v_balance <> 50000 then
      v_balance := private.apply_talent_transaction(v_user, gen_random_uuid(), 50000 - v_balance, 'saldo master no login');
    end if;
  end if;
  return v_balance;
end $$;

drop function if exists public.purchase_section(text, uuid);
create or replace function public.purchase_section(p_section text, p_operation uuid, p_expected_price bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_balance bigint;
  v_cost bigint;
  v_reason text := 'seção ' || p_section;
  v_used_reason text;
  v_owned boolean;
begin
  if p_operation is null or p_expected_price is null or p_expected_price <= 0 or coalesce(p_section, '') not in
    ('HISTORY', 'POETRY', 'MAJOR', 'MINOR', 'GOSPEL_ACTS', 'PAULINE', 'GENERAL', 'REVELATION') then
    raise exception 'Compra de seção inválida.';
  end if;
  v_balance := private.lock_talent_wallet(v_user);
  select reason into v_used_reason from private.purchase_requests where user_id = v_user and operation_id = p_operation;
  if found and v_used_reason <> v_reason then
    raise exception 'Identificador de compra já usado para outra operação.';
  end if;
  select exists (select 1 from private.purchased_sections where user_id = v_user and section = p_section) into v_owned;
  if v_used_reason is not null and not v_owned then
    raise exception 'A compra registrada não está mais disponível.';
  end if;
  if v_used_reason is null and exists
    (select 1 from private.talent_transactions where user_id = v_user and operation_id = p_operation) then
    raise exception 'Identificador de compra já utilizado.';
  end if;
  if v_used_reason is null and exists
    (select 1 from private.character_requests where user_id = v_user and operation_id = p_operation) then
    raise exception 'Identificador de compra já utilizado.';
  end if;
  if v_owned then
    insert into private.purchase_requests (user_id, operation_id, reason) values (v_user, p_operation, v_reason)
      on conflict (user_id, operation_id) do nothing;
    return jsonb_build_object('balance', v_balance, 'alreadyOwned', true);
  end if;
  select round(5000 * power(1.2::numeric, count(*)::numeric))::bigint into v_cost
    from private.purchased_sections where user_id = v_user;
  if v_cost <> p_expected_price then raise exception 'O preço da seção mudou. Atualize e confirme novamente.'; end if;
  v_balance := private.apply_talent_transaction(v_user, p_operation, -v_cost, v_reason);
  insert into private.purchased_sections (user_id, section) values (v_user, p_section);
  insert into private.purchase_requests (user_id, operation_id, reason) values (v_user, p_operation, v_reason);
  return jsonb_build_object('balance', v_balance, 'alreadyOwned', false);
end $$;

drop function if exists public.purchase_book(text, uuid);
create or replace function public.purchase_book(p_book text, p_operation uuid, p_expected_price bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_book private.book_catalogue;
  v_balance bigint;
  v_reason text := 'livro ' || p_book;
  v_used_reason text;
  v_owned boolean;
begin
  if p_operation is null or p_expected_price is null or p_expected_price <= 0 then
    raise exception 'Compra de livro inválida.';
  end if;
  select * into v_book from private.book_catalogue where id = p_book and active;
  if not found then
    raise exception 'Livro não encontrado.';
  end if;
  v_balance := private.lock_talent_wallet(v_user);
  select reason into v_used_reason from private.purchase_requests where user_id = v_user and operation_id = p_operation;
  if found and v_used_reason <> v_reason then
    raise exception 'Identificador de compra já usado para outra operação.';
  end if;
  select exists (select 1 from private.purchased_books where user_id = v_user and book_id = p_book) into v_owned;
  if v_used_reason is not null and not v_owned then
    raise exception 'A compra registrada não está mais disponível.';
  end if;
  if v_used_reason is null and exists
    (select 1 from private.talent_transactions where user_id = v_user and operation_id = p_operation) then
    raise exception 'Identificador de compra já utilizado.';
  end if;
  if v_used_reason is null and exists
    (select 1 from private.character_requests where user_id = v_user and operation_id = p_operation) then
    raise exception 'Identificador de compra já utilizado.';
  end if;
  if v_owned then
    insert into private.purchase_requests (user_id, operation_id, reason) values (v_user, p_operation, v_reason)
      on conflict (user_id, operation_id) do nothing;
    return jsonb_build_object('balance', v_balance, 'alreadyOwned', true);
  end if;
  if v_book.section <> 'PENTATEUCH' and not exists
    (select 1 from private.purchased_sections where user_id = v_user and section = v_book.section) then
    raise exception 'Desbloqueie a seção antes de comprar este livro.';
  end if;
  if v_book.price <> p_expected_price then raise exception 'O preço do livro mudou. Atualize e confirme novamente.'; end if;
  v_balance := private.apply_talent_transaction(v_user, p_operation, -v_book.price, v_reason);
  insert into private.purchased_books (user_id, book_id) values (v_user, p_book);
  insert into private.purchase_requests (user_id, operation_id, reason) values (v_user, p_operation, v_reason);
  return jsonb_build_object('balance', v_balance, 'alreadyOwned', false);
end $$;

create or replace function public.talent_inventory()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
begin
  return jsonb_build_object(
    'sections', coalesce((select jsonb_agg(section order by section) from private.purchased_sections where user_id = v_user), '[]'::jsonb),
    'books', coalesce((select jsonb_agg(book_id order by book_id) from private.purchased_books where user_id = v_user), '[]'::jsonb)
  );
end $$;

create or replace function private.character_slots(p_profile jsonb, p_sex text)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_defaults private.character_defaults;
  v_selections jsonb := p_profile->'svgParts'->p_sex;
  v_result jsonb := '{}'::jsonb;
  v_slot text;
  v_value text;
begin
  select * into v_defaults from private.character_defaults where sex = p_sex;
  if not found then raise exception 'Catálogo de personagens indisponível.'; end if;
  if v_selections is null then
    v_selections := case when p_sex = 'male' then v_defaults.selections else '{}'::jsonb end;
  end if;
  if jsonb_typeof(v_selections) <> 'object' then raise exception 'Personagem inválido.'; end if;
  foreach v_slot in array array['hair-back','base','skin','clothes','pants','shirt','shoes','face','nose','mouth','hair-front','accessories'] loop
    if v_selections ? v_slot and jsonb_typeof(v_selections->v_slot) not in ('string', 'null') then
      raise exception 'Peça de personagem inválida.';
    end if;
    v_value := case when v_slot = 'face' and not (v_selections ? v_slot) then v_defaults.face
      else coalesce(v_selections->>v_slot, '') end;
    if char_length(v_value) > 250 then raise exception 'Peça de personagem inválida.'; end if;
    v_result := jsonb_set(v_result, array[v_slot], to_jsonb(v_value), true);
  end loop;
  return v_result;
end $$;

create or replace function public.character_profile()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_profile private.character_profiles;
begin
  select * into v_profile from private.character_profiles where user_id = v_user;
  if not found then return jsonb_build_object('profile', null, 'revision', 0); end if;
  return jsonb_build_object('profile', v_profile.profile, 'revision', v_profile.revision);
end $$;

create or replace function public.talent_state()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_character private.character_profiles;
begin
  select * into v_character from private.character_profiles where user_id = v_user;
  return jsonb_build_object(
    'balance', coalesce((select balance from private.talent_wallets where user_id = v_user), 0),
    'sections', coalesce((select jsonb_agg(section order by section) from private.purchased_sections where user_id = v_user), '[]'::jsonb),
    'books', coalesce((select jsonb_agg(book_id order by book_id) from private.purchased_books where user_id = v_user), '[]'::jsonb),
    'profile', v_character.profile,
    'characterRevision', coalesce(v_character.revision, 0),
    'wins', (select jsonb_object_agg(m.mode, coalesce(t.wins, 0)) from
      unnest(array['PENTATEUCH','HISTORY','POETRY','MAJOR','MINOR','GOSPEL_ACTS','PAULINE','GENERAL','REVELATION','AT','NT','ALL']) m(mode)
      left join private.trophy_progress t on t.user_id = v_user and t.mode = m.mode),
    'trophies', (select jsonb_object_agg(m.mode, coalesce(t.legacy_levels, '[]'::jsonb)) from
      unnest(array['PENTATEUCH','HISTORY','POETRY','MAJOR','MINOR','GOSPEL_ACTS','PAULINE','GENERAL','REVELATION','AT','NT','ALL']) m(mode)
      left join private.trophy_progress t on t.user_id = v_user and t.mode = m.mode)
  );
end $$;

drop function if exists public.character_save(uuid, bigint, jsonb);
create or replace function public.character_save(p_operation uuid, p_revision bigint, p_profile jsonb, p_expected_cost bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_current private.character_profiles;
  v_request private.character_requests;
  v_balance bigint;
  v_count integer := 0;
  v_sex text;
  v_slot text;
  v_old jsonb;
  v_new jsonb;
  v_old_pair text;
  v_new_pair text;
  v_automatic_back text;
  v_linked_back boolean;
begin
  if p_operation is null or p_revision is null or p_revision < 0 or p_expected_cost is null or p_expected_cost < 0 or
    jsonb_typeof(p_profile) is distinct from 'object' or octet_length(p_profile::text) > 20000 or
    coalesce(p_profile->>'sex', '') not in ('male', 'female') or
    (p_profile ? 'svgParts' and jsonb_typeof(p_profile->'svgParts') is distinct from 'object') then
    raise exception 'Personagem inválido.';
  end if;
  perform private.character_slots(p_profile, 'male');
  perform private.character_slots(p_profile, 'female');
  v_balance := private.lock_talent_wallet(v_user);
  select * into v_request from private.character_requests where user_id = v_user and operation_id = p_operation;
  if found then
    if v_request.profile <> p_profile or v_request.revision <> p_revision or v_request.expected_cost <> p_expected_cost then
      raise exception 'Identificador de personalização já utilizado.';
    end if;
    select * into v_current from private.character_profiles where user_id = v_user;
    if not found then raise exception 'Personalização registrada não está mais disponível.'; end if;
    return jsonb_build_object('balance', v_balance, 'profile', v_current.profile, 'revision', v_current.revision);
  end if;
  if exists (select 1 from private.talent_transactions where user_id = v_user and operation_id = p_operation) or
    exists (select 1 from private.purchase_requests where user_id = v_user and operation_id = p_operation) then
    raise exception 'Identificador de personalização já utilizado.';
  end if;
  select * into v_current from private.character_profiles where user_id = v_user for update;
  if found then
    if v_current.revision <> p_revision then raise exception 'CHARACTER_CONFLICT'; end if;
    v_count := (v_current.profile->>'sex' is distinct from p_profile->>'sex')::integer;
    foreach v_sex in array array['male', 'female'] loop
      v_old := private.character_slots(v_current.profile, v_sex);
      v_new := private.character_slots(p_profile, v_sex);
      select back into v_old_pair from private.character_hair_pairs where sex = v_sex and front = v_old->>'hair-front';
      select back into v_new_pair from private.character_hair_pairs where sex = v_sex and front = v_new->>'hair-front';
      v_automatic_back := coalesce(v_new_pair,
        case when v_old_pair is not null and v_old->>'hair-back' = v_old_pair then '' else v_old->>'hair-back' end);
      v_linked_back := v_old->>'hair-front' <> v_new->>'hair-front' and
        v_old->>'hair-back' <> v_new->>'hair-back' and v_new->>'hair-back' = v_automatic_back;
      foreach v_slot in array array['hair-back','base','skin','clothes','pants','shirt','shoes','face','nose','mouth','hair-front','accessories'] loop
        if not (v_slot = 'hair-back' and v_linked_back) and v_old->>v_slot is distinct from v_new->>v_slot then
          v_count := v_count + 1;
        end if;
      end loop;
    end loop;
    if v_count * 2000 <> p_expected_cost then
      raise exception 'O custo da personalização mudou. Atualize e confirme novamente.';
    end if;
    if v_count > 0 then
      v_balance := private.apply_talent_transaction(v_user, p_operation, -(v_count * 2000), 'personalização');
    end if;
    update private.character_profiles set profile = p_profile, revision = revision + 1
      where user_id = v_user returning * into v_current;
  else
    if p_revision <> 0 then raise exception 'CHARACTER_CONFLICT'; end if;
    if p_expected_cost <> 0 then raise exception 'O custo da personalização mudou. Atualize e confirme novamente.'; end if;
    insert into private.character_profiles (user_id, profile, revision) values (v_user, p_profile, 1)
      returning * into v_current;
  end if;
  insert into private.character_requests (user_id, operation_id, profile, revision, expected_cost)
    values (v_user, p_operation, p_profile, p_revision, p_expected_cost);
  return jsonb_build_object('balance', v_balance, 'profile', v_current.profile, 'revision', v_current.revision);
end $$;

create or replace function private.quiz_section_matches(p_section text, p_mode text)
returns boolean language sql immutable set search_path = '' as $$
  select case p_mode
    when 'ALL' then true
    when 'AT' then p_section = any (array['PENTATEUCH', 'HISTORY', 'POETRY', 'MAJOR', 'MINOR'])
    when 'NT' then p_section = any (array['GOSPEL_ACTS', 'PAULINE', 'GENERAL', 'REVELATION'])
    else p_section = p_mode
  end
$$;

create or replace function private.quiz_mode_unlocked(p_user uuid, p_mode text)
returns boolean language sql stable set search_path = '' as $$
  select case
    when p_mode = 'PENTATEUCH' then true
    when p_mode in ('AT', 'NT', 'ALL') then
      not exists (
        select 1 from unnest(array['HISTORY', 'POETRY', 'MAJOR', 'MINOR', 'GOSPEL_ACTS', 'PAULINE', 'GENERAL', 'REVELATION']) as sections(section)
        where private.quiz_section_matches(sections.section, p_mode)
          and not exists (select 1 from private.purchased_sections where user_id = p_user and section = sections.section)
      )
    else exists (select 1 from private.purchased_sections where user_id = p_user and section = p_mode)
  end
$$;

create or replace function public.quiz_start(p_session uuid, p_mode text, p_practice boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_session private.quiz_sessions;
  v_questions text[] := array[]::text[];
  v_group text[];
  v_difficulty integer;
  v_count integer;
begin
  if p_session is null or p_practice is null or coalesce(p_mode, '') not in
    ('PENTATEUCH', 'HISTORY', 'POETRY', 'MAJOR', 'MINOR', 'GOSPEL_ACTS', 'PAULINE', 'GENERAL', 'REVELATION', 'AT', 'NT', 'ALL') then
    raise exception 'Partida inválida.';
  end if;
  if not private.quiz_mode_unlocked(v_user, p_mode) then
    raise exception 'Desbloqueie o modo antes de jogar.';
  end if;
  select * into v_session from private.quiz_sessions where id = p_session for update;
  if found then
    if v_session.user_id <> v_user or v_session.mode <> p_mode or v_session.practice <> p_practice then
      raise exception 'Identificador de partida já utilizado.';
    end if;
    return jsonb_build_object('id', v_session.id, 'questions', v_session.questions, 'position', v_session.position, 'status', v_session.status);
  end if;
  for v_difficulty in 1..4 loop
    v_count := case when v_difficulty = 4 then 1 else 5 end;
    select array_agg(q.id) into v_group from (
      select id from private.quiz_questions
      where active and difficulty = v_difficulty and (p_practice or private.quiz_section_matches(section, p_mode))
      order by case when private.quiz_section_matches(section, p_mode) then 0 else 1 end, random()
      limit v_count
    ) q;
    if coalesce(cardinality(v_group), 0) <> v_count then
      raise exception 'Perguntas insuficientes para este modo e nível.';
    end if;
    v_questions := v_questions || v_group;
  end loop;
  insert into private.quiz_sessions (id, user_id, mode, practice, questions, used_questions)
    values (p_session, v_user, p_mode, p_practice, v_questions, v_questions)
    on conflict (id) do nothing;
  select * into v_session from private.quiz_sessions where id = p_session for update;
  if v_session.user_id <> v_user or v_session.mode <> p_mode or v_session.practice <> p_practice then
    raise exception 'Identificador de partida já utilizado.';
  end if;
  return jsonb_build_object('id', v_session.id, 'questions', v_session.questions, 'position', v_session.position, 'status', v_session.status);
end $$;

create or replace function public.quiz_answer(p_session uuid, p_position integer, p_answer text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_session private.quiz_sessions;
  v_previous private.quiz_answers;
  v_correct boolean;
  v_balance bigint;
  v_reward bigint;
begin
  if p_session is null or p_position is null or p_position not between 0 and 15 or
    p_answer is null or char_length(p_answer) > 500 then
    raise exception 'Resposta inválida.';
  end if;
  select * into v_session from private.quiz_sessions where id = p_session and user_id = v_user for update;
  if not found then raise exception 'Partida não encontrada.'; end if;
  select * into v_previous from private.quiz_answers where session_id = p_session and position = p_position;
  if found then
    if v_previous.answer <> p_answer then raise exception 'Esta pergunta já foi respondida.'; end if;
    select coalesce((select balance from private.talent_wallets where user_id = v_user), 0) into v_balance;
    return jsonb_build_object('correct', v_previous.correct, 'balance', v_balance, 'position', v_session.position, 'status', v_session.status);
  end if;
  if v_session.status <> 'playing' or v_session.position <> p_position then
    raise exception 'Esta pergunta não está disponível.';
  end if;
  select answer = p_answer into v_correct from private.quiz_questions where id = v_session.questions[p_position + 1];
  if not found then raise exception 'Pergunta não encontrada.'; end if;
  insert into private.quiz_answers (session_id, position, answer, correct)
    values (p_session, p_position, p_answer, v_correct);
  if v_correct then
    v_reward := (array[100,100,100,100,100,200,200,200,200,200,400,400,400,400,400,800])[p_position + 1];
    v_balance := private.apply_talent_transaction(v_user, gen_random_uuid(), v_reward, 'quiz ' || p_session::text || ' ' || p_position::text);
    if p_position = 15 and not v_session.practice then
      insert into private.trophy_progress (user_id, mode, wins) values (v_user, v_session.mode, 1)
        on conflict (user_id, mode) do update set wins = private.trophy_progress.wins + 1;
    end if;
    update private.quiz_sessions set position = position + 1,
      status = case when position = 15 then 'won' else 'playing' end
      where id = p_session returning * into v_session;
  else
    update private.quiz_sessions set status = 'wrong' where id = p_session returning * into v_session;
    select coalesce((select balance from private.talent_wallets where user_id = v_user), 0) into v_balance;
  end if;
  return jsonb_build_object('correct', v_correct, 'balance', v_balance, 'position', v_session.position, 'status', v_session.status);
end $$;

create or replace function public.quiz_skip(p_session uuid, p_position integer, p_question text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
  v_session private.quiz_sessions;
  v_replacement text;
  v_difficulty integer;
begin
  select * into v_session from private.quiz_sessions where id = p_session and user_id = v_user for update;
  if not found then raise exception 'Partida não encontrada.'; end if;
  if p_position is null or p_position <> v_session.position or v_session.status <> 'playing' or p_position = 15 then
    raise exception 'Não é possível pular esta pergunta.';
  end if;
  select replacement_question into v_replacement from private.quiz_skips
    where session_id = p_session and position = p_position and previous_question = p_question;
  if found then
    if v_replacement <> v_session.questions[p_position + 1] then raise exception 'Este pulo já foi superado.'; end if;
    return jsonb_build_object('question', v_replacement);
  end if;
  if v_session.skips >= 3 or p_question is distinct from v_session.questions[p_position + 1] then
    raise exception 'Não é possível pular esta pergunta.';
  end if;
  select difficulty into v_difficulty from private.quiz_questions where id = p_question;
  select id into v_replacement from private.quiz_questions
    where active and difficulty = v_difficulty and not (id = any (v_session.used_questions))
      and (v_session.practice or private.quiz_section_matches(section, v_session.mode))
    order by random() limit 1;
  if v_replacement is null then raise exception 'Não há outra pergunta disponível para este nível.'; end if;
  insert into private.quiz_skips values (p_session, p_position, p_question, v_replacement);
  v_session.questions[p_position + 1] := v_replacement;
  update private.quiz_sessions set questions = v_session.questions,
    used_questions = array_append(used_questions, v_replacement), skips = skips + 1 where id = p_session;
  return jsonb_build_object('question', v_replacement);
end $$;

create or replace function public.quiz_stop(p_session uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
begin
  update private.quiz_sessions set status = 'stopped' where id = p_session and user_id = v_user and status = 'playing';
  if not found and not exists (select 1 from private.quiz_sessions where id = p_session and user_id = v_user) then
    raise exception 'Partida não encontrada.';
  end if;
end $$;

create or replace function public.cancel_pending_challenge(p_request uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_talent_economy();
begin
  if p_request is null then raise exception 'Identificador de criação inválido.'; end if;
  perform private.lock_talent_wallet(v_user);
  if exists (select 1 from private.challenge_requests where user_id = v_user and request_id = p_request) then
    return jsonb_build_object('created', true);
  end if;
  insert into private.cancelled_challenge_requests (user_id, request_id) values (v_user, p_request)
    on conflict (user_id, request_id) do nothing;
  return jsonb_build_object('created', false);
end $$;

create or replace function private.challenge_player_level(p_user uuid)
returns integer language plpgsql stable set search_path = '' as $$
declare
  v_mode text;
  v_wins integer;
  v_levels jsonb;
  v_earned integer;
  v_level integer := 1;
begin
  foreach v_mode in array array['PENTATEUCH','HISTORY','POETRY','MAJOR','MINOR','GOSPEL_ACTS','PAULINE','GENERAL','REVELATION'] loop
    select wins, legacy_levels into v_wins, v_levels from private.trophy_progress where user_id = p_user and mode = v_mode;
    v_wins := coalesce(v_wins, 0);
    v_levels := coalesce(v_levels, '[]'::jsonb);
    v_earned := ((v_wins >= 1 or v_levels ? 'Fácil')::integer +
      (v_wins >= 2 or v_levels ? 'Moderado')::integer +
      (v_wins >= 3 or v_levels ? 'Difícil')::integer);
    exit when v_earned = 0 or not private.quiz_mode_unlocked(p_user, v_mode) or
      not exists (select 1 from private.book_catalogue where section = v_mode and active) or
      exists (select 1 from private.book_catalogue b where b.section = v_mode and b.active and not exists
        (select 1 from private.purchased_books p where p.user_id = p_user and p.book_id = b.id));
    v_level := v_level + 1;
    exit when v_earned < 3;
  end loop;
  return v_level;
end $$;

create or replace function public.save_progress(p_user uuid, p_data jsonb, p_revision bigint, p_score integer)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_revision bigint;
begin
  if v_user is null or p_user is distinct from v_user then
    raise exception 'Entre na sua conta para salvar o progresso.';
  end if;
  if p_revision = 0 then
    insert into public.player_saves (user_id, data, revision) values (v_user, p_data, 1)
      on conflict (user_id) do nothing
      returning revision into v_revision;
  else
    update public.player_saves set data = p_data, revision = revision + 1, updated_at = now()
      where user_id = v_user and revision = p_revision
      returning revision into v_revision;
  end if;
  if v_revision is null then
    raise exception 'SAVE_CONFLICT';
  end if;
  update public.profiles set score = greatest(coalesce(p_score, 0), 0) where id = v_user;
  return v_revision;
end $$;

create or replace function public.get_ranking()
returns table (username text, score integer, church text, district text, field text, union_name text, is_current boolean)
language sql stable security definer set search_path = '' as $$
  select p.username, p.score, p.church, p.district, p.field, p.union_name, p.id = auth.uid()
  from public.profiles p
  where auth.uid() is not null and coalesce(p.church, p.district, p.field, p.union_name) is not null
  order by p.score desc, p.username
  limit 500;
$$;

-- ---------------------------------------------------------------- Desafios

create or replace function private.now_ms()
returns bigint language sql volatile set search_path = '' as $$
  select floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
$$;

create or replace function private.valid_text(p_value jsonb, p_max integer)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(p_value) = 'string'
    and btrim(p_value #>> '{}', E' \t\r\n') <> ''
    and char_length(p_value #>> '{}') <= p_max, false);
$$;

create or replace function private.validate_questions(p_items jsonb, p_kind text)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_min integer := case when p_kind = 'section' then 5 else 1 end;
  v_max integer := case when p_kind = 'section' then 16 else 100 end;
  v_item jsonb;
  v_options jsonb;
  v_clean jsonb := '[]';
begin
  if coalesce(jsonb_typeof(p_items), '') <> 'array' then
    raise exception 'Informe de % a % perguntas.', v_min, v_max;
  end if;
  if jsonb_array_length(p_items) not between v_min and v_max then
    raise exception 'Informe de % a % perguntas.', v_min, v_max;
  end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_options := v_item->'options';
    if not private.valid_text(v_item->'text', 500)
       or coalesce(jsonb_typeof(v_options), '') <> 'array'
       or coalesce(jsonb_typeof(v_item->'correct'), '') <> 'number'
       or v_item->>'correct' !~ '^[0-3]$' then
      raise exception 'Preencha a pergunta, as quatro alternativas e a resposta correta.';
    end if;
    if jsonb_array_length(v_options) <> 4
       or exists (select 1 from jsonb_array_elements(v_options) o where not private.valid_text(o.value, 250)) then
      raise exception 'Preencha a pergunta, as quatro alternativas e a resposta correta.';
    end if;
    v_clean := v_clean || jsonb_build_object(
      'text', btrim(v_item->>'text', E' \t\r\n'),
      'options', (select jsonb_agg(btrim(o.value, E' \t\r\n') order by o.ordinality)
                  from jsonb_array_elements_text(v_options) with ordinality o),
      'correct', (v_item->>'correct')::integer
    );
  end loop;
  return v_clean;
end $$;

create or replace function private.validate_section_questions(p_items jsonb, p_section text, p_user uuid)
returns void language plpgsql stable set search_path = '' as $$
declare
  v_item jsonb;
  v_id text;
  v_used text[] := array[]::text[];
begin
  if coalesce(p_section, '') not in
    ('PENTATEUCH', 'HISTORY', 'POETRY', 'MAJOR', 'MINOR', 'GOSPEL_ACTS', 'PAULINE', 'GENERAL', 'REVELATION') or
    not private.quiz_mode_unlocked(p_user, p_section) then
    raise exception 'Desbloqueie a seção antes de criar este desafio.';
  end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    select id into v_id from private.quiz_questions q
      where q.active and q.section = p_section and btrim(q.text, E' \t\r\n') = v_item->>'text'
        and (select jsonb_agg(btrim(o.value, E' \t\r\n') order by o.ordinality)
             from jsonb_array_elements_text(q.options) with ordinality o) = v_item->'options'
        and btrim(q.answer, E' \t\r\n') = (v_item->'options')->>((v_item->>'correct')::integer);
    if not found or v_id = any (v_used) then
      raise exception 'As perguntas do desafio não correspondem à seção selecionada.';
    end if;
    v_used := array_append(v_used, v_id);
  end loop;
end $$;

create or replace function private.phase(p_code text, p_now bigint)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_start bigint;
  v_count integer;
  v_players integer;
  v_answered integer;
  v_last bigint;
  v_announcement_end bigint;
  v_question_end bigint;
  v_answer_end bigint;
  v_reveal_end bigint;
  v_ranking_end bigint;
begin
  select started_at, jsonb_array_length(questions) into v_start, v_count
    from public.challenge_rooms where code = p_code;
  if v_start is null then
    return jsonb_build_object('name', 'waiting');
  end if;
  for i in 0 .. v_count - 1 loop
    v_announcement_end := v_start + 3000;
    v_question_end := v_announcement_end + 4000;
    select count(*), count(answers->(i::text)), max((answers->(i::text)->>'answeredAt')::bigint)
      into v_players, v_answered, v_last
      from public.challenge_players where code = p_code;
    v_answer_end := v_question_end + 15000;
    if v_players > 0 and v_answered = v_players then
      v_answer_end := least(v_answer_end, greatest(v_question_end, v_last));
    end if;
    v_reveal_end := v_answer_end + 2000;
    v_ranking_end := v_reveal_end + 3000;
    if p_now < v_announcement_end then
      return jsonb_build_object('name', 'announcement', 'index', i, 'startsAt', v_start, 'endsAt', v_announcement_end);
    elsif p_now < v_question_end then
      return jsonb_build_object('name', 'question', 'index', i, 'startsAt', v_announcement_end, 'endsAt', v_question_end);
    elsif p_now < v_answer_end then
      return jsonb_build_object('name', 'answer', 'index', i, 'startsAt', v_question_end, 'endsAt', v_answer_end);
    elsif p_now < v_reveal_end then
      return jsonb_build_object('name', 'reveal', 'index', i, 'startsAt', v_answer_end, 'endsAt', v_reveal_end);
    elsif p_now < v_ranking_end then
      return jsonb_build_object('name', 'ranking', 'index', i, 'startsAt', v_reveal_end, 'endsAt', v_ranking_end);
    end if;
    v_start := v_ranking_end;
  end loop;
  return jsonb_build_object('name', 'finished', 'finishedAt', v_start);
end $$;

create or replace function private.ranking(p_code text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(
      jsonb_build_object('id', user_id, 'name', name, 'avatar', avatar, 'score', score, 'ready', ready)
      order by score desc, name collate "C"), '[]'::jsonb)
  from (
    select p.user_id, p.name, p.avatar, p.ready or p.user_id = r.host as ready,
      (select coalesce(sum((a.value->>'points')::integer), 0) from jsonb_each(p.answers) a) as score
    from public.challenge_players p
    join public.challenge_rooms r on r.code = p.code
    where p.code = p_code
  ) ranked;
$$;

-- Paga os prêmios uma única vez quando a partida termina.
create or replace function private.settle(p_code text, p_now bigint)
returns void language plpgsql set search_path = '' as $$
declare
  v_room public.challenge_rooms;
  v_places jsonb;
  v_total integer;
  v_shares integer[];
  v_awards jsonb := '{}';
  v_index integer := 0;
  v_end integer;
  v_numerator integer;
  v_remainder integer := 0;
  v_group integer;
  v_amount integer;
begin
  select * into v_room from public.challenge_rooms where code = p_code;
  if v_room.started_at is null or v_room.settled or private.phase(p_code, p_now)->>'name' <> 'finished' then
    return;
  end if;
  select * into v_room from public.challenge_rooms where code = p_code for update;
  if v_room.settled then
    return;
  end if;
  perform 1 from private.talent_wallets w
    join public.challenge_players p on p.user_id = w.user_id and p.code = p_code
    order by w.user_id for update of w;
  v_places := private.ranking(p_code);
  v_total := jsonb_array_length(v_places);
  v_shares := case when v_total <= 3 then array[100] else array[50, 35, 15] end;
  while v_index < v_total loop
    v_end := v_index + 1;
    while v_end < v_total and v_places->v_end->>'score' = v_places->v_index->>'score' loop
      v_end := v_end + 1;
    end loop;
    select v_room.fee * v_total * coalesce(sum(s), 0) + v_remainder into v_numerator
      from unnest(v_shares[v_index + 1 : v_end]) s;
    v_group := v_numerator / 100;
    v_remainder := v_numerator % 100;
    for j in v_index .. v_end - 1 loop
      v_amount := v_group / (v_end - v_index)
        + case when j - v_index < v_group % (v_end - v_index) then 1 else 0 end;
      v_awards := v_awards || jsonb_build_object(v_places->j->>'id', v_amount);
      if v_amount > 0 then
        perform private.apply_talent_transaction(
          (v_places->j->>'id')::uuid, gen_random_uuid(), v_amount, 'prêmio de desafio ' || p_code
        );
      end if;
    end loop;
    v_index := v_end;
  end loop;
  update public.challenge_rooms set awards = v_awards, settled = true where code = p_code;
end $$;

create or replace function public.challenge(p_action text, p_input jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_username text;
  v_now bigint := private.now_ms();
  v_code text := upper(coalesce(p_input->>'code', ''));
  v_room public.challenge_rooms;
  v_player public.challenge_players;
  v_is_player boolean := false;
  v_balance bigint;
  v_questions jsonb;
  v_avatar jsonb;
  v_fee numeric;
  v_level numeric;
  v_phase jsonb;
  v_index text;
  v_question jsonb;
  v_choice integer;
  v_pending record;
  v_participant record;
  v_request uuid;
  v_existing_request private.challenge_requests;
begin
  if v_user is null then
    raise exception 'Entre na sua conta para desafiar.';
  end if;
  if not exists (select 1 from private.migration_history where name = '20261225_reset_test_economy') then
    raise exception 'O Desafiar está indisponível até a migração de talentos ser concluída.';
  end if;
  if p_action is distinct from 'balance' and p_input->>'protocol' is distinct from '3' then
    raise exception 'Atualize o aplicativo antes de usar talentos no Desafiar.';
  end if;
  select username into v_username from public.profiles where id = v_user;
  if v_username is null then
    raise exception 'Perfil não encontrado. Saia da conta e entre novamente.';
  end if;
  insert into private.talent_wallets (user_id) values (v_user) on conflict (user_id) do nothing;

  for v_pending in
    select r.code from public.challenge_rooms r
    where r.started_at is not null and not r.settled and (r.code = v_code or r.host = v_user
      or exists (select 1 from public.challenge_players p where p.code = r.code and p.user_id = v_user))
    order by r.code
  loop
    perform private.settle(v_pending.code, v_now);
  end loop;

  if p_action = 'balance' then
    select balance into v_balance from private.talent_wallets where user_id = v_user;
    return jsonb_build_object('balance', v_balance, 'protocol', 3);
  end if;

  select jsonb_strip_nulls(jsonb_build_object('sex', profile->'sex', 'svgParts', profile->'svgParts'))
    into v_avatar from private.character_profiles where user_id = v_user;

  if p_action = 'create' then
    if coalesce(p_input->>'requestId', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Identificador de criação inválido.';
    end if;
    v_request := (p_input->>'requestId')::uuid;
    select balance into v_balance from private.talent_wallets where user_id = v_user for update;
    if exists (select 1 from private.cancelled_challenge_requests where user_id = v_user and request_id = v_request) then
      raise exception 'Esta criação de sala foi descartada.';
    end if;
    select * into v_existing_request from private.challenge_requests
      where user_id = v_user and request_id = v_request;
    if found then
      if v_existing_request.input <> p_input - 'protocol' - 'requestId' then
        raise exception 'Identificador de criação já usado com dados diferentes.';
      end if;
      v_code := v_existing_request.room_code;
      select * into v_room from public.challenge_rooms where code = v_code;
      if v_room.cancelled then
        return jsonb_build_object('cancelled', true);
      end if;
    else
      if v_balance < 5000 then
        raise exception 'Talentos insuficientes para criar a sala.';
      end if;
      if coalesce(jsonb_typeof(p_input->'fee'), '') <> 'number' then
        raise exception 'A taxa deve estar entre 0 e 100, com até duas casas decimais.';
      end if;
      v_fee := (p_input->>'fee')::numeric;
      if v_fee < 0 or v_fee > 100 or v_fee * 100 <> round(v_fee * 100) then
        raise exception 'A taxa deve estar entre 0 e 100, com até duas casas decimais.';
      end if;
      if coalesce(jsonb_typeof(p_input->'level'), '') <> 'number' then
        raise exception 'Nível inválido.';
      end if;
      v_level := (p_input->>'level')::numeric;
      if v_level <> trunc(v_level) or v_level not between 1 and 10 then
        raise exception 'Nível inválido.';
      end if;
      v_level := private.challenge_player_level(v_user);
      if coalesce(p_input->>'kind', '') not in ('custom', 'section') then
        raise exception 'Tipo de pergunta inválido.';
      end if;
      v_questions := private.validate_questions(p_input->'questions', p_input->>'kind');
      if p_input->>'kind' = 'section' then
        perform private.validate_section_questions(v_questions, p_input->>'section', v_user);
      end if;
      loop
        v_code := (100000 + floor(random() * 900000))::integer::text;
        insert into public.challenge_rooms (code, host, kind, fee, capacity, questions)
          values (v_code, v_user, p_input->>'kind', (v_fee * 100)::integer, v_level::integer * 10, v_questions)
          on conflict (code) do nothing;
        exit when found;
      end loop;
      if p_input->>'kind' = 'section' then
        insert into public.challenge_players (code, user_id, name, avatar, ready, last_seen)
          values (v_code, v_user, v_username, v_avatar, true, v_now);
      end if;
      perform private.apply_talent_transaction(v_user, gen_random_uuid(), -5000, 'criação de desafio ' || v_code);
      insert into private.challenge_requests (user_id, request_id, room_code, input)
        values (v_user, v_request, v_code, p_input - 'protocol' - 'requestId');
      select * into v_room from public.challenge_rooms where code = v_code;
    end if;
  else
    if p_action = 'status' then
      select * into v_room from public.challenge_rooms where code = v_code;
    else
      select * into v_room from public.challenge_rooms where code = v_code for update;
    end if;
    if v_room.code is null then
      raise exception 'Sala não encontrada.';
    end if;
    select * into v_player from public.challenge_players where code = v_code and user_id = v_user;
    v_is_player := found;

    if p_action = 'join' then
      if v_room.cancelled then
        raise exception 'Esta sala foi cancelada.';
      end if;
      if v_room.started_at is not null and v_room.host <> v_user and not v_is_player then
        raise exception 'Esta partida já começou.';
      end if;
      if not v_is_player and not (v_room.host = v_user and v_room.kind = 'custom') then
        if (select count(*) from public.challenge_players where code = v_code) >= v_room.capacity then
          raise exception 'A sala está cheia.';
        end if;
        insert into public.challenge_players (code, user_id, name, avatar, ready, last_seen)
          values (v_code, v_user, v_username, v_avatar, v_room.host = v_user, v_now);
      end if;
    elsif p_action = 'ready' then
      if not v_is_player or v_room.started_at is not null then
        raise exception 'Não é possível confirmar presença agora.';
      end if;
      if v_room.host = v_user then
        raise exception 'O criador da sala já está confirmado.';
      end if;
      if (select balance from private.talent_wallets where user_id = v_user) < v_room.fee then
        raise exception 'Talentos insuficientes para a partida.';
      end if;
      update public.challenge_players set ready = true, last_seen = v_now where code = v_code and user_id = v_user;
    elsif p_action = 'remove' then
      if v_room.host <> v_user or v_room.started_at is not null then
        raise exception 'Somente o organizador pode retirar jogadores antes do início.';
      end if;
      delete from public.challenge_players
        where code = v_code and user_id::text = p_input->>'playerId' and user_id <> v_room.host;
      if not found then
        raise exception 'Jogador não encontrado.';
      end if;
    elsif p_action = 'leave' then
      if v_room.host = v_user then
        raise exception 'O criador da sala não pode sair como convidado.';
      end if;
      if v_room.started_at is not null then
        raise exception 'A partida já começou; não é possível sair agora.';
      end if;
      delete from public.challenge_players where code = v_code and user_id = v_user;
      if not found then
        raise exception 'Você não participa desta sala.';
      end if;
      return jsonb_build_object('left', true);
    elsif p_action = 'cancel' then
      if v_room.host <> v_user or v_room.started_at is not null then
        raise exception 'Somente o criador pode cancelar a sala antes do início.';
      end if;
      update public.challenge_rooms set cancelled = true where code = v_code;
      return jsonb_build_object('cancelled', true);
    elsif p_action = 'start' then
      if v_room.cancelled then
        raise exception 'Esta sala foi cancelada.';
      end if;
      if v_room.host <> v_user or v_room.started_at is not null then
        raise exception 'Somente o organizador pode iniciar a partida.';
      end if;
      if (select count(*) from public.challenge_players where code = v_code) < 2 then
        raise exception 'São necessários pelo menos dois jogadores.';
      end if;
      if exists (select 1 from public.challenge_players
                 where code = v_code and user_id <> v_room.host and (not ready or v_now - last_seen > 10000)) then
        raise exception 'Aguarde os demais jogadores presentes confirmarem.';
      end if;
      perform 1 from private.talent_wallets w
        join public.challenge_players p on p.user_id = w.user_id and p.code = v_code
        order by w.user_id for update of w;
      if exists (select 1 from private.talent_wallets w
                 join public.challenge_players p on p.user_id = w.user_id and p.code = v_code
                 where w.balance < v_room.fee) then
        raise exception 'Um jogador não tem talentos suficientes.';
      end if;
      if v_room.fee > 0 then
        for v_participant in select user_id from public.challenge_players where code = v_code order by user_id loop
          perform private.apply_talent_transaction(
            v_participant.user_id, gen_random_uuid(), -v_room.fee, 'taxa de desafio ' || v_code
          );
        end loop;
      end if;
      update public.challenge_rooms set started_at = v_now where code = v_code;
    elsif p_action = 'answer' then
      v_phase := private.phase(v_code, v_now);
      if not v_is_player or v_phase->>'name' <> 'answer'
         or coalesce(jsonb_typeof(p_input->'answer'), '') <> 'number'
         or p_input->>'answer' !~ '^[0-3]$' then
        raise exception 'Não é possível responder agora.';
      end if;
      v_index := v_phase->>'index';
      if v_player.answers ? v_index then
        raise exception 'Você já respondeu a esta pergunta.';
      end if;
      v_choice := (p_input->>'answer')::integer;
      update public.challenge_players set answers = answers || jsonb_build_object(v_index, jsonb_build_object(
          'choice', v_choice,
          'answeredAt', v_now,
          'points', case when v_choice = (v_room.questions->(v_index::integer)->>'correct')::integer
            then ceil(((v_phase->>'endsAt')::bigint - v_now) / 1000.0)::integer else 0 end
        ))
        where code = v_code and user_id = v_user;
    elsif p_action is distinct from 'status' then
      raise exception 'Operação de desafio inválida.';
    end if;

    select * into v_room from public.challenge_rooms where code = v_code;
    if v_room.cancelled and p_action = 'status' then
      return jsonb_build_object('cancelled', true);
    end if;
    if v_room.host <> v_user
       and not exists (select 1 from public.challenge_players where code = v_code and user_id = v_user) then
      raise exception 'Você não participa desta sala.';
    end if;
    update public.challenge_players set last_seen = v_now
      where code = v_code and user_id = v_user and v_now - last_seen > 2000;
  end if;

  select * into v_player from public.challenge_players where code = v_code and user_id = v_user;
  v_is_player := found;
  select balance into v_balance from private.talent_wallets where user_id = v_user;
  v_phase := private.phase(v_code, v_now);
  v_index := v_phase->>'index';
  if v_index is not null then
    v_question := v_room.questions->(v_index::integer);
    v_question := jsonb_build_object(
        'text', v_question->'text',
        'options', case when v_phase->>'name' in ('answer', 'reveal') then v_question->'options' else '[]'::jsonb end
      ) || case when v_phase->>'name' = 'reveal'
        then jsonb_build_object('correct', v_question->'correct') else '{}'::jsonb end;
  end if;

  return jsonb_build_object(
    'code', v_room.code, 'host', v_room.host = v_user, 'hostId', v_room.host, 'player', v_is_player,
    'kind', v_room.kind, 'fee', v_room.fee, 'capacity', v_room.capacity,
    'count', jsonb_array_length(v_room.questions), 'balance', v_balance, 'phase', v_phase,
    'now', v_now, 'finishedAt', v_phase->'finishedAt', 'question', v_question,
    'answered', coalesce(v_player.answers ? v_index, false),
    'selected', v_player.answers->v_index->'choice',
    'players', private.ranking(v_code), 'awards', v_room.awards
  );
end $$;

-- ---------------------------------------------------------------- Execução das funções

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.username_available(text), public.save_progress(uuid, jsonb, bigint, integer),
  public.get_ranking(), public.challenge(text, jsonb), public.talent_balance(),
  public.purchase_section(text, uuid, bigint), public.purchase_book(text, uuid, bigint), public.talent_inventory(), public.talent_login(),
  public.character_profile(), public.character_save(uuid, bigint, jsonb, bigint), public.talent_state(),
  public.cancel_pending_challenge(uuid),
  public.quiz_start(uuid, text, boolean), public.quiz_answer(uuid, integer, text),
  public.quiz_skip(uuid, integer, text), public.quiz_stop(uuid) from public, anon, authenticated;
grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.save_progress(uuid, jsonb, bigint, integer),
  public.get_ranking(), public.challenge(text, jsonb), public.talent_balance(),
  public.purchase_section(text, uuid, bigint), public.purchase_book(text, uuid, bigint), public.talent_inventory(), public.talent_login(),
  public.character_profile(), public.character_save(uuid, bigint, jsonb, bigint), public.talent_state(),
  public.cancel_pending_challenge(uuid),
  public.quiz_start(uuid, text, boolean), public.quiz_answer(uuid, integer, text),
  public.quiz_skip(uuid, integer, text), public.quiz_stop(uuid) to authenticated;

commit;

notify pgrst, 'reload schema';
