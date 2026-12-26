# Banco de Perguntas Bíblicas — Nova Almeida Atualizada

Banco de perguntas para jogo on-line, baseado no texto da Bíblia na versão
**Nova Almeida Atualizada (NAA)**. São **18.082 perguntas** de múltipla escolha
(4 opções), categorizadas por testamento, seção, livro e dificuldade, com
referência bíblica, explicação e sistema de dicas com personagens.

## Conteúdo do pacote

Um arquivo JSON por seção da Bíblia. Cada arquivo é uma **lista (array) de
objetos**, um objeto por pergunta, em UTF-8.

| Arquivo | Seção | Testamento | Perguntas |
|---|---|---|---:|
| `secao-1-pentateuco.json` | 1 · Pentateuco | Antigo | 3.219 |
| `secao-2-livros-historicos.json` | 2 · Livros Históricos | Antigo | 4.661 |
| `secao-3-livros-poeticos.json` | 3 · Livros Poéticos | Antigo | 2.248 |
| `secao-4-profetas-maiores.json` | 4 · Profetas Maiores | Antigo | 2.409 |
| `secao-5-profetas-menores.json` | 5 · Profetas Menores | Antigo | 824 |
| `secao-6-evangelhos-e-atos.json` | 6 · Evangelhos e Atos | Novo | 2.931 |
| `secao-7-cartas-paulinas.json` | 7 · Cartas Paulinas | Novo | 1.124 |
| `secao-8-cartas-gerais.json` | 8 · Cartas Gerais | Novo | 423 |
| `secao-9-apocalipse.json` | 9 · Apocalipse | Novo | 243 |
| **Total** | | | **18.082** |

## Como o sistema reconhece o JSON

1. Leia o arquivo como texto **UTF-8** e faça o parse JSON padrão da sua
   linguagem. O resultado é um array; cada elemento é uma pergunta.
2. Não há cabeçalho, metadados nem objeto raiz: o array é o conteúdo inteiro.
   Para usar o banco completo, concatene os arrays dos 9 arquivos.
3. Cada pergunta é identificada pelo campo **`id`**, único em todo o banco
   (ex.: `gen-0001`, `gen-c0001`, `mat-t0001`). Use o `id` como chave primária
   ao importar para um banco de dados — ele é estável entre versões.
4. Os campos de classificação são numéricos e têm o nome legível ao lado
   (`secao`/`secao_nome`, `dificuldade`/`dificuldade_nome`): filtre e ordene
   pelos números, exiba os nomes.

Exemplo de leitura (JavaScript):

```js
import fs from 'node:fs';

const arquivos = [
  'secao-1-pentateuco.json', 'secao-2-livros-historicos.json',
  'secao-3-livros-poeticos.json', 'secao-4-profetas-maiores.json',
  'secao-5-profetas-menores.json', 'secao-6-evangelhos-e-atos.json',
  'secao-7-cartas-paulinas.json', 'secao-8-cartas-gerais.json',
  'secao-9-apocalipse.json',
];

const perguntas = arquivos.flatMap(a =>
  JSON.parse(fs.readFileSync(a, 'utf-8')));

console.log(perguntas.length); // 18082

// Filtrar, por exemplo, só nível Salomão do Novo Testamento:
const salomaoNT = perguntas.filter(q => q.dificuldade === 4 && q.testamento === 2);
```

Exemplo de leitura (Python):

```python
import json, glob

perguntas = []
for arquivo in sorted(glob.glob('secao-*.json')):
    with open(arquivo, encoding='utf-8') as f:
        perguntas.extend(json.load(f))

print(len(perguntas))  # 18082
```

## Estrutura de cada pergunta

```json
{
  "id": "mat-t0001",
  "testamento": 2,
  "secao": 6,
  "secao_nome": "Evangelhos e Atos",
  "livro": "Mateus",
  "dificuldade": 1,
  "dificuldade_nome": "fácil",
  "rodada": 3,
  "tipo_correlacao": null,
  "tema": "geografia",
  "pergunta": "Em que cidade da Judeia Jesus nasceu, segundo Mateus?",
  "opcoes": { "A": "Nazaré", "B": "Jericó", "C": "Belém", "D": "Cafarnaum" },
  "resposta": "C",
  "referencia": "Mateus 2.1",
  "explicacao": "Jesus nasceu em Belém da Judeia, nos dias do rei Herodes.",
  "dicas": {
    "certa":  { "personagem": "Estêvão", "letra": "C" },
    "errada": { "personagem": "Noemi",   "letra": "B" }
  }
}
```

### Campos

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | string | Identificador único e estável da pergunta. O prefixo indica o livro (ex.: `gen` = Gênesis, `mat` = Mateus). Sem sufixo = rodada 1; `-c` = correlação (rodada 2); `-t` = temática (rodada 3). |
| `testamento` | número | `1` = Antigo Testamento, `2` = Novo Testamento. |
| `secao` | número | Seção da Bíblia, de 1 a 9 (ver tabela de arquivos). |
| `secao_nome` | string | Nome da seção, para exibição. |
| `livro` | string | Livro ao qual a pergunta pertence (livro-âncora). |
| `dificuldade` | número | `1` fácil, `2` moderado, `3` difícil, `4` Salomão (a mais difícil, pontuação máxima). |
| `dificuldade_nome` | string | Nome da dificuldade, para exibição. |
| `rodada` | número | Origem da pergunta: `1` conteúdo do livro, `2` correlação, `3` temática. |
| `tipo_correlacao` | string ou null | Só na rodada 2: `"versiculos"` (correlação dentro do capítulo), `"capitulos"` (entre capítulos do livro) ou `"livros"` (entre livros da seção). Nas demais rodadas é `null`. |
| `tema` | string ou null | Só na rodada 3: `"geografia"`, `"cronologia"` ou `"quem_disse"`. Nas demais rodadas é `null`. |
| `pergunta` | string | Enunciado. Até 100 caracteres na rodada 1; até 150 nas rodadas 2 e 3. |
| `opcoes` | objeto | As quatro alternativas, nas chaves `"A"`, `"B"`, `"C"` e `"D"`. Até 50 caracteres cada na rodada 1; até 100 nas rodadas 2 e 3. |
| `resposta` | string | Letra da alternativa correta: `"A"`, `"B"`, `"C"` ou `"D"`. |
| `referencia` | string | Referência bíblica que sustenta a resposta, no formato `Livro capítulo.versículo` (ex.: `Mateus 2.1`). Perguntas de correlação trazem os trechos cruzados (ex.: `Gênesis 1.3 e Gênesis 1.14-19`). |
| `explicacao` | string | Breve explicação da resposta certa. Até 300 caracteres na rodada 1; até 350 nas rodadas 2 e 3. |
| `dicas` | objeto | Sistema de dicas com dois personagens (ver abaixo). |

### Sistema de dicas (`dicas`)

No jogo, dois personagens dão uma dica de letra: um acerta e o outro erra.

- `dicas.certa.personagem`: personagem **positivo da mesma seção** da
  pergunta. `dicas.certa.letra` é sempre igual a `resposta`.
- `dicas.errada.personagem`: personagem de **qualquer seção do testamento
  contrário**. `dicas.errada.letra` é sempre uma letra **diferente** da
  resposta.

O jogo deve embaralhar a ordem de apresentação dos dois personagens para o
jogador não saber quem está certo. Deus e Jesus nunca aparecem como
personagem de dica.

## As três rodadas

- **Rodada 1 — conteúdo (7.781 perguntas):** quantidade por livro igual aos
  versículos do livro divididos por 4, arredondado. Dificuldades na
  proporção original de 40% fácil, 25% moderado, 25% difícil e 10% Salomão
  (as Salomão desta rodada foram depois rebaixadas para difícil).
- **Rodada 2 — correlação (5.501 perguntas):** exigem cruzar informações —
  entre versículos do capítulo (3.667), entre capítulos do livro (1.184) e
  entre livros da seção (650). O nível Salomão existe só a partir daqui e na
  rodada 3, nas perguntas mais complexas.
- **Rodada 3 — temática (4.800 perguntas):** geografia bíblica (1.800),
  cronologia bíblica (1.200) e “quem disse?” (1.800), com citações fiéis ao
  texto da NAA.

Distribuição final por dificuldade: fácil 4.068 · moderado 5.416 ·
difícil 7.560 · Salomão 1.038.

## Sugestões de uso no jogo

- **Sorteio por dificuldade:** filtre por `dificuldade` conforme a fase do
  jogo (ex.: fases iniciais só `1` e `2`; fase final inclui `4`).
- **Modos por seção/livro/tema:** filtre por `secao`, `livro`, `tema` ou
  `tipo_correlacao` para criar modos como “só Evangelhos”, “só geografia”
  ou “só correlação entre livros”.
- **Não repetir perguntas:** guarde os `id` já usados por jogador/partida e
  exclua-os do sorteio.
- **Embaralhar alternativas:** se embaralhar as letras das opções, ajuste
  também `resposta` e as letras das `dicas` para acompanhar a nova posição.
- **Tela de resposta:** mostre `explicacao` e `referencia` após o jogador
  responder.
- **Validação na importação:** confira se `resposta` é uma das letras de
  `opcoes`, se `dicas.certa.letra === resposta` e se
  `dicas.errada.letra !== resposta`. O banco já é entregue validado nesses
  pontos, sem perguntas duplicadas e com as letras de resposta equilibradas.

## Observações

- Codificação: **UTF-8** (acentos em português). Não abra como Latin-1.
- Passagens paralelas (ex.: evangelhos sinóticos) podem gerar perguntas sobre
  o mesmo fato em livros diferentes, com enunciados diferenciados. Filtrar
  por seção/livro reduz a repetição numa mesma partida.
- A conferência de correção foi feita por amostragem em cada lote de
  geração; se encontrar algum item a corrigir, o `id` identifica a pergunta
  de forma única.
