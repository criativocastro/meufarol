# BibliaPlay

Quiz bíblico local inspirado em game shows de perguntas e respostas.

## Executar

```powershell
node server.js
```

Depois abra http://127.0.0.1:3000

## Supabase (contas e salas na nuvem)

**Status de produção:** a migração da economia foi aplicada e esta versão já foi publicada na Vercel. O domínio canônico é `https://www.bibliaplay.app` (o endereço sem `www` redireciona para ele). O Supabase Auth usa esse endereço como **Site URL** e permite redirecionamentos para `https://www.bibliaplay.app/**`, `https://meufarol.vercel.app/**` e `http://127.0.0.1:3000/**`. O painel, desempenho, biblioteca e loja foram conferidos em modo somente leitura; não foram realizadas compras nem partidas de produção. Não execute o SQL novamente.

A migração foi testada em um projeto Supabase de homologação com uma cópia parcial dos dados. Testes autenticados da API cobriram ganhos, compras, personagem e partidas Desafiar com dois jogadores, inclusive cobrança de taxa e pagamento de prêmio. Na interface, foram testados cadastro, ganho no quiz, compras de seção e livro, personalização inicial e paga, persistência após recarga e recusa de compra sem saldo. Também foram testados criação, início, respostas e resultado de uma partida Desafiar pela interface, com o segundo jogador controlado pela API. Em 25/12/2026, foi gerado um novo dump e restauradas localmente as 24 tabelas de dados da aplicação (`public` e `private`) em PostgreSQL 18 isolado, com registros mínimos em Auth contendo apenas IDs referenciados e sem importar credenciais; as chaves estrangeiras foram validadas. A tentativa de restauração integral em PostgreSQL comum parou porque a extensão `supabase_vault` não estava disponível. Isso não comprova a recuperação integral de Auth, Storage e configurações do projeto, que permanece pendente. O projeto está no plano Free, que não inclui backups agendados.

O backup lógico pode conter hashes de senhas e sessões: restrinja o acesso a ele e às cópias usadas na restauração. Conferir ou ler o arquivo não substitui um teste de recuperação. O `pg_dump` não inclui definições globais de roles; conforme a [documentação do Supabase](https://supabase.com/docs/guides/self-hosting/restore-from-platform), objetos do Storage e configurações do projeto exigem recuperação separada, e um dump bruto pode conter objetos internos incompatíveis com uma restauração direta.

Procedimento de referência para futuras alterações no esquema:

1. Com o Docker Desktop iniciado, gere um dump local e protegido com `.\scripts\backup-supabase.ps1 -ProjectRef kdmtqmycfsyvhpzkodop -PoolerHost aws-0-us-east-2.pooler.supabase.com`; a senha é solicitada sem eco e o arquivo fica fora do repositório, em `%LOCALAPPDATA%\MeuFarol\backups`. O pooler de sessão permite a conexão por IPv4; sem `-PoolerHost`, o script usa a conexão direta, que exige acesso IPv6 (ou o complemento IPv4 do Supabase). O dump contém dados sensíveis: não o envie nem o versione. Teste a restauração primeiro em homologação, nunca no projeto dos jogadores. O dump do banco não inclui os objetos binários do Storage nem a configuração do projeto.
2. Confira os catálogos com `node scripts\generate-quiz-catalog.js --check` e `node scripts\generate-character-catalog.js --check`. Caso estejam desatualizados, gere-os sem `--check` e revise as alterações.
3. Gere o SQL único com `node scripts\build-economy-deployment.js | Out-File -Encoding utf8 "$env:TEMP\meu-farol-economia.sql"`. Execute esse arquivo inteiro no SQL Editor do projeto de homologação; não execute o esquema e a migração separadamente. A transação reverte ambos se houver erro.
4. No ambiente de homologação, publique esta versão e teste com contas reais: login, ganhos no quiz, compras, personagem e uma sala Desafiar com pelo menos dois jogadores. Confirme a preservação de perfis, troféus e histórico e o reset autorizado de saldos, livros, seções e salas antigas.
5. Antes de futuras mudanças destrutivas, valide a homologação, programe uma janela de manutenção, confirme um novo backup restaurável e publique o app compatível imediatamente após a migração. Para esta versão, a migração e a publicação já ocorreram; atualize as abas e repita os testes reais.

Com `supabase-config.js` em branco, o jogo funciona somente neste navegador, como descrito nas demais seções. Preenchido, passa a usar contas do Supabase Auth, progresso salvo na nuvem, ranking entre contas reais e salas do Desafiar compartilhadas pela internet. Contas e progresso começam do zero; os dados locais não são apagados nem importados.

1. Aguarde a implantação coordenada de [supabase.sql](supabase.sql) e da migração da economia antes de utilizar esta versão na nuvem.
2. Em **Authentication → URL Configuration**, informe `http://127.0.0.1:3000` em **Site URL** (ou o endereço onde o jogo for publicado).
3. Em **Authentication → Sign In / Providers → Email**, desative **Confirm email** para testar. Para manter a confirmação com jogadores reais, configure um SMTP próprio: o envio padrão do Supabase é muito limitado.
4. Em **Project Settings → API Keys**, copie a URL do projeto e a chave **publicável** para [supabase-config.js](supabase-config.js). Nunca use a chave secreta (`sb_secret_` ou `service_role`).
5. Atualize a página e crie uma conta.

Se uma versão anterior do `supabase.sql` já tiver sido executada, apague as tabelas `questions`, `leaderboard` e `game_sessions`, que não são usadas e ficaram sem regras de acesso.

Nesta versão, a carteira, as compras, as respostas premiadas e os resultados das salas são verificados pelo banco. As perguntas e respostas do quiz continuam disponíveis no aplicativo, portanto não há garantia contra consultas externas ou automação. A pontuação do ranking continua enviada pelo navegador, mas o banco a limita ao máximo possível nas partidas registradas; os troféus anteriores são preservados na migração, mas não podem ser verificados retroativamente. Não use o jogo para premiações reais. Se o mesmo usuário alterar o progresso em dois aparelhos ao mesmo tempo, prevalece o que salvar primeiro.

O servidor `node server.js` atende apenas este computador. Para jogar pela internet, publique na Vercel.

## Segurança

- Aplique [20261230_security_hardening.sql](migrations/20261230_security_hardening.sql) no SQL Editor (homologação primeiro). Ela identifica a conta master pelo ID, limita a pontuação do ranking e fecha as tabelas antigas `questions`, `leaderboard` e `game_sessions`, se existirem.
- Para cadastrar outra conta master, execute no SQL Editor `insert into private.master_accounts (user_id) values ('<ID em Authentication → Users>');`. Nunca coloque emails ou senhas reais no código: o repositório e o site são públicos.
- Os cabeçalhos de segurança ficam em [vercel.json](vercel.json) e também são usados por `node server.js`. Ao trocar o projeto Supabase ou a versão da biblioteca, atualize a `Content-Security-Policy` e, em `cloud.js`, o hash `supabaseLibraryIntegrity`.

## Publicar na Vercel

1. Confira [supabase-config.js](supabase-config.js) e envie o projeto ao GitHub.
2. Em [vercel.com/new](https://vercel.com/new), importe o repositório e clique em **Deploy**, sem alterar as opções: [vercel.json](vercel.json) já define o build.
3. No Supabase, em **Authentication → URL Configuration**, use o domínio público canônico como **Site URL**, inclua o domínio público e, se necessário, o endereço da Vercel em **Redirect URLs**, e mantenha `http://127.0.0.1:3000/**` para continuar testando no computador. Atualmente, o domínio canônico é `https://www.bibliaplay.app`.

Cada novo `git push` atualiza o site. O build ([scripts/build-vercel.js](scripts/build-vercel.js)) publica em `dist/` apenas o que o navegador usa, incluindo os ebooks de `ebooks/` e o pacote de personagens. O Estúdio de Personagens continua disponível somente localmente, pois precisa gravar arquivos. As pastas antigas `Imagens/Masculino` e `Imagens/Feminino` são usadas apenas por esse estúdio; o jogo e a versão publicada não as carregam.

Para testar, inclusive o SQL em um Postgres embutido:

```powershell
npm install
node --test tests/*.test.js
```

## Conta local (sem Supabase)
A conta de teste fica salva no armazenamento local do navegador após concluir o cadastro. Use sempre o mesmo navegador e endereço: `localhost` e `127.0.0.1` mantêm dados separados, e limpar os dados do site apaga a conta local. A senha é guardada no navegador como hash (PBKDF2); contas antigas são convertidas no primeiro login. Isso não protege contra quem usa o mesmo navegador, então use somente uma senha de teste que não seja usada em outros serviços.

A primeira tela é de cadastro ou login. A conta local existente é preservada para o próximo acesso. A tela inicial do jogo fica disponível somente durante uma sessão autenticada; ao sair da conta, o próximo acesso apresenta novamente a tela de login. Apenas a conta master recebe 500 talentos ao entrar. Ao clicar no avatar, o menu mostra o nome de usuário da conta e oferece a opção de sair.

Se o navegador ainda não possuir uma conta, o aplicativo cria uma conta padrão local: email `jogador@meufarol.local` e senha `1234`.

A tela inicial mostra o personagem personalizado e oferece atalhos para editá-lo e para o ranking demonstrativo. Clique no avatar do perfil para acessar a personalização, o Estúdio local e a edição do jogador. O nível e o total de troféus aparecem no perfil. O primeiro desbloqueio de seção custa 50 talentos e cada desbloqueio seguinte custa 20% a mais, arredondado para duas casas decimais; os modos abrangentes são liberados automaticamente.

O nome e o ícone BibliaPlay no menu retornam ao início. O menu permanece visível nas áreas de navegação; durante uma partida, é necessário confirmar a saída. **Nova Rodada** abre a seleção de modo na faixa inicial, já exibindo o último modo jogado pela conta sem abrir automaticamente a lista de opções; o modo pode ser alterado ao clicar na caixa. **Como jogar** apresenta instruções em tópicos expansíveis.

A aba **Minha Biblioteca** começa diretamente na coleção, com o menu principal fixo no topo; a aba **Conquistas** mantém o mesmo menu e leva à estante de troféus. Ao abrir um livro comprado, o ebook aparece como uma página de leitura com rolagem vertical, controles para aumentar ou diminuir a fonte e alternância entre tema claro e escuro. Os 66 arquivos Markdown ficam em `ebooks/`; o formato e a correspondência dos livros estão descritos em [ebooks/README.md](ebooks/README.md). Na tela de partida, o tempo restante aparece somente na barra abaixo da pergunta, com os segundos dentro dela; a posição do antigo marcador ao lado de Eliminar permanece vazia. Ao confirmar uma resposta, as ajudas ficam visualmente transparentes e a confirmação aparece na área de feedback acima delas, com botões Não e Sim da mesma largura dos itens de ajuda. Ao confirmar a parada, as opções também são Não e Sim, em vermelho claro e azul claro. O botão **Parar** é vermelho claro e recebe um destaque breve ao passar o mouse. O resultado identifica o usuário e suas posições resumidas na igreja, no distrito e no campo.

Alguns identificadores internos, a conta local padrão, o alias antigo da Vercel e a pasta de backups conservam o nome anterior por compatibilidade; renomeá-los apagaria ou dificultaria o acesso a dados e configurações existentes.

No modo local, na primeira abertura após a atualização anterior da economia, o saldo, as compras, os desbloqueios, os troféus e os históricos locais são zerados uma única vez. A conta e o personagem personalizado são preservados. Como cada navegador e endereço possui dados próprios, a redefinição acontece separadamente em cada um; feche ou atualize outras abas antigas do jogo antes de continuar.

Ao tentar uma compra ou alteração paga sem talentos suficientes, o jogo informa que é necessário acertar mais perguntas para ganhar talentos.

Para a conta master, os ícones flutuantes de celular e computador abrem uma prévia visual da tela atual nos tamanhos 390 × 844 e 1280 × 800. A prévia não é interativa e a partida continua enquanto estiver aberta; feche-a para voltar a jogar.

## Desafiar

O Desafiar exige o Supabase e uma conta conectada; o modo local está desativado. Após a implantação coordenada, ele usa a mesma carteira de talentos do jogo.

O esquema inclui uma carteira iniciada em zero, compras verificadas no servidor e um protocolo que registra taxas e prêmios nessa carteira. A migração [20261225_reset_test_economy.sql](migrations/20261225_reset_test_economy.sql) foi aplicada uma vez no Supabase real: cancelou as salas antigas e zerou saldos, livros comprados e seções desbloqueadas, preservando perfil, troféus e histórico. A revisão dos saves foi incrementada para impedir a gravação de cópias antigas. Não execute a migração novamente.

Se o aviso de servidor desatualizado aparecer, atualize a configuração do Supabase e as abas de todos os participantes. Os jogadores aparecem numerados em sequência; em caso de empate, a divisão dos prêmios continua considerando a pontuação empatada.

Cada conta comum começa com zero talentos. Criar uma sala custa 50 talentos; entrar na sala é gratuito. O organizador escolhe uma taxa de 0 a 100 por jogador, cobrada somente ao iniciar, depois de todos confirmarem presença e terem saldo. São necessários pelo menos dois jogadores. O limite é de 10 jogadores por nível do criador, calculado no servidor. Uma confirmação conta como presente enquanto o navegador da sala mantiver contato com o servidor. Antes de iniciar, o organizador pode retirar alguém que não esteja mais disponível.

O organizador participa quando escolhe perguntas de uma seção desbloqueada; o servidor verifica se elas pertencem ao catálogo dessa seção. Com perguntas próprias, o organizador conhece as respostas e apenas organiza. Ele já entra confirmado e apenas os demais participantes precisam confirmar presença. Em ambos os formulários, o participante aparece automaticamente com o nome de usuário da conta. Para uma seção, são selecionadas de 5 a 16 perguntas, respeitando também a quantidade disponível; seções com menos de cinco perguntas ficam indisponíveis. Para perguntas próprias, o limite é de 100. Cada questão tem três segundos de anúncio, quatro segundos de leitura e até 15 segundos para responder. A barra de tempo é exibida somente durante a escolha da resposta. Quando todos respondem ou o tempo acaba, a resposta correta é destacada durante dois segundos. Uma resposta correta vale de 15 a 1 ponto conforme o tempo restante; respostas erradas e não respondidas valem zero. O ranking mostra um pódio das três primeiras posições por três segundos entre as perguntas e antes do resultado.

Com dois ou três jogadores, o prêmio integral vai ao primeiro; com quatro ou mais, o valor arrecadado é dividido em 50%, 35% e 15%. Jogadores empatados dividem o total das posições que ocupam; quando necessário, centavos restantes são distribuídos por ordem alfabética. O pódio é revelado de trás para frente.

## Ajudas

Cada botão Pulo pode ser usado uma vez por partida. Dica apresenta, no painel de feedback, os personagens e as letras definidos na pergunta: a dica certa acompanha a resposta e a outra indica uma opção errada. A ordem dos personagens é embaralhada, e ambos usam a imagem de amostra do Homem Empresário. A dica fecha em **Conclui** ou ao acionar outro botão do jogo. Eliminar gira uma roleta e remove apenas alternativas erradas. Cada uma dessas ajudas também pode ser usada uma vez por partida. O cronômetro permanece visível e continua durante a Dica; pausa somente durante a animação de Eliminar, voltando após as alternativas serem retiradas. Na última pergunta, permanece a restrição de não usar Pulo ou Dica; Eliminar está disponível.

A barra de tempo fica vermelha quando restam menos de dez segundos. A confirmação de resposta e a confirmação de parada usam o mesmo painel de feedback acima das ajudas; Não/Continuar e Sim/Parar agora têm dimensões equivalentes às caixas de ajuda. Ao perguntar **Deseja parar?**, o cronômetro continua correndo; o painel informa os talentos ao parar ou acertar, e o tempo esgotado encerra a rodada normalmente. Os botões dessas confirmações têm a mesma altura de **Parar** e **Confirmar**.

A área do personagem na partida usa `Imagens/Fundo.svg` como cenário.

A tela da partida mostra o valor alcançado e os resultados de acertar, parar ou errar. As cinco primeiras respostas certas rendem 1 talento cada, as cinco seguintes 2 cada, as próximas cinco 4 cada e a última 8, totalizando 43. Os ganhos são creditados à carteira a cada acerto. Ao errar ou deixar o tempo acabar, a pontuação da partida é metade do valor alcançado, arredondada para baixo; na última pergunta, é zero. Os talentos já creditados permanecem na carteira. A roleta de Eliminar mostra o resultado e retorna automaticamente à pergunta; as alternativas sorteadas são animadas antes da retomada do cronômetro.

As dicas e seus personagens são carregados diretamente de `dicas.certa` e `dicas.errada` em cada pergunta do banco. A importação verifica que as letras correspondem à resposta certa e a uma alternativa diferente, e que os personagens não são Deus nem Jesus.

## Banco de perguntas

O catálogo principal usa os nove arquivos JSON de `banco-perguntas/` (18.082 perguntas). O navegador carrega sob demanda somente as seções necessárias ao modo escolhido. Cada arquivo preserva os IDs, níveis, alternativas, referência, explicação e as duas dicas com os nomes e letras indicados no JSON. A estrutura original e suas regras estão descritas em [banco-perguntas/README.md](./banco-perguntas/README.md).

Para validar os arquivos e atualizar o seed de uma instalação nova e a migração de catálogo para uma instalação existente, execute `node scripts\\generate-quiz-catalog.js`; `node scripts\\generate-quiz-catalog.js --check` confere se estão sincronizados. Em instalações já existentes, aplique uma única vez [20261226_import_bible_questions.sql](./migrations/20261226_import_bible_questions.sql) no banco. Não reaplique essa migração. O build Vercel publica os JSON junto ao site.

Os pesos da roleta são configurados em `eliminationWeights` no `app.js`, na ordem de 0, 1, 2 e 3 alternativas eliminadas. No nível fácil, zero alternativas nunca são sorteadas; nos níveis seguintes, as chances de zero aumentam. Para os níveis 1 a 4, as chances são: 0/75/20/5%, 30/50/17/3%, 36/50/12/2% e 40/50/9/1%.

## Distrito

O cadastro exige um nome de usuário único neste navegador: 3–20 caracteres, começando por uma letra, com letras sem acento, números, ponto ou sublinhado. A vinculação comunitária opcional usa filtros encadeados na ordem União, Campo, Distrito e Igreja. A estrutura está pronta e o catálogo ainda está vazio em `accountOrganizationHierarchy`, em [app.js](./app.js); cada União recebe `fields`, cada Campo `districts` e cada Distrito `churches`. A aba Distrito também permite vincular um perfil existente à hierarquia demonstrativa. Sem Supabase, a pontuação acumulada é exibida localmente e o pódio usa dados fictícios de demonstração; com Supabase, o ranking mostra as contas reais vinculadas a uma unidade.

## Personagens e loja

O jogo carrega as bases, cabelos, tons de pele, roupas e expressões de `Imagens/personagens-jogo/`, conforme os caminhos definidos em `dados.json`. As camadas SVG usam o mesmo `viewBox` e são desenhadas na ordem do catálogo. As expressões do pacote são controladas pelo jogo; a expressão normal usa a animação de piscada de quatro segundos. A cor dos olhos pode ser Castanho, Verde ou Azul; o jogo recolore os elementos `.iris` da expressão sem alterar pupilas, pálpebras ou brilhos. Nas dicas, os personagens usam combinações aleatórias da categoria Tempos Bíblicos, compatíveis com o gênero do nome, e a posição da resposta correta alterna para evitar repetições consecutivas.

As roupas são compradas por **conjunto completo**. Estilo Geral é gratuito; Tempos Bíblicos custa 150 talentos, Soldados 200, Esportes 150, Profissões 350 e Adventista 500. Trocar entre conjuntos já disponíveis não tem custo adicional. A troca de tom de pele, estilo ou cor do cabelo e dos olhos custa 20 talentos por opção quando a personalização já foi concluída; a primeira personalização continua gratuita.

O build publica somente os assets do pacote novo e da biblioteca. O catálogo de preços usado pelo servidor é gerado e validado por `node scripts/generate-character-catalog.js`; a migração `migrations/20261227_character_outfits.sql` adiciona o inventário e as compras seguras no Supabase. A migração `migrations/20261228_character_eye_colors.sql` habilita a paleta dos olhos e a validação/cobrança dessa opção; aplique-a no projeto Supabase antes de publicar esta versão.

## Biblioteca e conquistas

Cada livro custa um talento por capítulo. Para comprar ou ler um livro é necessário desbloquear a seção correspondente. Livros já adquiridos são preservados, mas ficam bloqueados para leitura e não contam para o nível até a seção ser desbloqueada. O novo cenário não possui espaço para quadros e novas compras continuam indisponíveis.

A biblioteca começa diretamente na coleção. O cenário com avatar, mesa e prateleiras ilustrativas foi removido para priorizar os livros em telas pequenas. Os livros quebram automaticamente em novas linhas sem exigir rolagem lateral, e a grade de troféus usa de uma a três colunas conforme o tamanho da tela.

Ao abrir um livro comprado, a biblioteca apresenta um resumo baseado nas introduções do arquivo fornecido do Comentário Bíblico Andrews. Os resumos ficam em `book-summaries.json`; o aplicativo deve ser aberto pelo servidor local para carregá-los. Revise o conteúdo e confirme os direitos de uso antes de disponibilizá-lo publicamente.

As perguntas avançam automaticamente: cinco fáceis, cinco moderadas, cinco difíceis e uma Salomão. A cada vitória na mesma seção, a contagem aumenta: bronze com uma vitória, prata com duas e ouro com três. Vitórias posteriores continuam registradas, sem criar um novo nível de troféu. Só contam partidas vencidas com 16 perguntas distintas da seção e nos níveis correspondentes.

O nível do jogador é calculado pelos troféus e livros da conta, armazenados no navegador no modo local e verificados pelo servidor no modo conectado. O nível I permanece até conquistar o primeiro troféu e comprar todos os livros do Pentateuco, o que concede o nível II. Para avançar a cada nível seguinte, são necessários os três troféus de todas as seções anteriores, pelo menos um troféu da próxima e todos os livros dessas seções, com as respectivas seções desbloqueadas, nesta ordem: Livros Históricos, Livros Poéticos, Profetas Maiores, Profetas Menores, Evangelhos e Atos, Cartas Paulinas, Cartas Gerais e Apocalipse. O nível X é o máximo. O total de 36 inclui os três troféus de cada uma das nove seções e dos modos Antigo Testamento, Novo Testamento e Bíblia Toda; os troféus dos modos abrangentes não alteram a sequência de níveis.

O banco do Pentateuco foi ampliado para as quatro dificuldades; as demais seções ainda precisam de mais perguntas. Quando faltam perguntas em algum dos níveis da seção, o jogo oferece treino sem troféu, que pode incluir perguntas de outras seções.
