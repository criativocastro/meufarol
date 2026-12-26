# Ebooks da Bíblia — um ebook por livro

Coleção de **66 ebooks em Markdown**, um para cada livro da Bíblia, em
português brasileiro e codificação **UTF-8**, pensada para estudo: cada ebook
apresenta o livro e depois percorre seu conteúdo em texto corrido, capítulo a
capítulo, em linguagem acessível e didática. As referências bíblicas seguem a
**Nova Almeida Atualizada (NAA)**.

A coleção usa a mesma categorização do banco de perguntas bíblicas
(testamento, seção e livro), para os dois projetos conversarem entre si.

## Conteúdo do pacote

- `README.md` — este arquivo.
- 66 arquivos `.md`, um por livro, na ordem canônica.

### Convenção de nomes

`NN-<slug-do-livro>.md`, onde `NN` é a ordem do livro na Bíblia, com dois
dígitos (`01` a `66`), e o slug é o nome do livro em minúsculas, sem acentos
e com hífens. Exemplos: `01-genesis.md`, `19-salmos.md`,
`44-atos-dos-apostolos.md`, `66-apocalipse.md`. Ordenar os arquivos pelo nome
já entrega a ordem canônica.

## Estrutura de cada ebook

Todo ebook segue exatamente o mesmo molde:

1. **Frontmatter YAML** no topo, entre linhas `---`, com os metadados do livro.
2. **Título do livro** como cabeçalho de nível 1 (`# Gênesis`).
3. **`## Introdução`** — apresentação do livro: significado do título,
   autoria, contexto histórico, época, propósito, temas centrais, como o
   livro se organiza e sua mensagem. Elaborada a partir do *Comentário
   Bíblico Adventista*, em linguagem adaptada (não é cópia nem tradução
   literal do comentário). Pode conter subtítulos `###`.
4. **`## Informações importantes`** — texto de estudo em parágrafos, organizado
   em subtítulos `###` por capítulos ou blocos de capítulos/temas
   (ex.: `### Capítulos 1–3: ...`, `### Salmos 23–25: ...`), percorrendo o
   conteúdo do livro com referências bíblicas inseridas naturalmente no
   texto (ex.: “em Gênesis 1.3...”).
5. **Linha final de crédito**, após um separador `---`, indicando a fonte da
   introdução.

A extensão é proporcional ao tamanho do livro: ebooks de livros grandes
(Gênesis, Salmos, Isaías) são longos; os de livros de um capítulo
(Obadias, Filemom, 2 e 3 João, Judas) são breves.

### Frontmatter

```yaml
---
titulo: "Gênesis"
livro: "Gênesis"
ordem: 1
testamento: 1
testamento_nome: "Antigo Testamento"
secao: 1
secao_nome: "Pentateuco"
capitulos: 50
idioma: "pt-BR"
versao_biblica: "Nova Almeida Atualizada"
fonte_introducao: "Comentário Bíblico Adventista (linguagem adaptada)"
---
```

| Campo | Tipo | Descrição |
|---|---|---|
| `titulo` | string | Título do ebook (nome do livro). |
| `livro` | string | Nome do livro, igual ao usado no banco de perguntas. |
| `ordem` | número | Posição do livro na Bíblia, de 1 a 66. É a chave de ordenação e também o prefixo do nome do arquivo. |
| `testamento` | número | `1` = Antigo Testamento, `2` = Novo Testamento. |
| `testamento_nome` | string | Nome do testamento, para exibição. |
| `secao` | número | Seção da Bíblia, de 1 a 9 (mesma numeração do banco de perguntas). |
| `secao_nome` | string | Nome da seção, para exibição. |
| `capitulos` | número | Quantidade de capítulos do livro. |
| `idioma` | string | Sempre `"pt-BR"`. |
| `versao_biblica` | string | Versão das referências citadas. |
| `fonte_introducao` | string | Fonte a partir da qual a introdução foi elaborada. |

### Seções da Bíblia (campo `secao`)

| Seção | Nome | Testamento | Livros |
|---|---|---|---|
| 1 | Pentateuco | Antigo | Gênesis a Deuteronômio (5) |
| 2 | Livros Históricos | Antigo | Josué a Ester (12) |
| 3 | Livros Poéticos | Antigo | Jó a Cantares de Salomão (5) |
| 4 | Profetas Maiores | Antigo | Isaías a Daniel (5) |
| 5 | Profetas Menores | Antigo | Oseias a Malaquias (12) |
| 6 | Evangelhos e Atos | Novo | Mateus a Atos dos Apóstolos (5) |
| 7 | Cartas Paulinas | Novo | Romanos a Filemom (13) |
| 8 | Cartas Gerais | Novo | Hebreus a Judas (8) |
| 9 | Apocalipse | Novo | Apocalipse (1) |

## Como o sistema reconhece os ebooks

1. Liste os arquivos `*.md` ignorando `README.md` e ordene pelo nome: a ordem
   canônica vem do prefixo numérico.
2. Leia cada arquivo como **UTF-8**. O frontmatter é o bloco inicial entre as
   duas primeiras linhas `---`; o restante é Markdown comum.
3. Para identificar testamento, seção e livro, use os campos numéricos do
   frontmatter (`testamento`, `secao`, `ordem`) e exiba os campos `*_nome`.
   Não é preciso interpretar o nome do arquivo além da ordenação.
4. Para separar as partes do texto, procure os cabeçalhos exatos
   `## Introdução` e `## Informações importantes`. Dentro de cada parte, os
   subtítulos `###` marcam os blocos de leitura (capítulos ou temas) e servem
   como sumário interno do ebook.
5. Relação com o banco de perguntas: o campo `livro` é idêntico ao campo
   `livro` das perguntas, e `testamento`/`secao` usam os mesmos códigos.
   Assim, o sistema pode, por exemplo, abrir o ebook do livro de uma pergunta
   ou filtrar ebooks e perguntas pela mesma seção.

### Exemplo em JavaScript

```js
import fs from 'node:fs';

function lerEbook(arquivo) {
  const texto = fs.readFileSync(arquivo, 'utf-8');
  const [, frontmatter, corpo] = texto.split(/^---$/m);
  const meta = {};
  for (const linha of frontmatter.trim().split('\n')) {
    const [chave, ...resto] = linha.split(':');
    const valor = resto.join(':').trim().replace(/^"|"$/g, '');
    meta[chave.trim()] = /^\d+$/.test(valor) ? Number(valor) : valor;
  }
  const [introducao, informacoes] = corpo
    .split(/^## Informações importantes$/m)
    .map(parte => parte.replace(/^## Introdução$/m, '').trim());
  return { meta, introducao, informacoes };
}

const arquivos = fs.readdirSync('.')
  .filter(a => /^\d{2}-.*\.md$/.test(a))
  .sort();

const ebooks = arquivos.map(lerEbook);
console.log(ebooks.length);                 // 66
console.log(ebooks[0].meta);                // { titulo: 'Gênesis', ordem: 1, ... }
const poeticos = ebooks.filter(e => e.meta.secao === 3);
```

### Exemplo em Python

```python
import glob, re

def ler_ebook(arquivo):
    texto = open(arquivo, encoding='utf-8').read()
    _, frontmatter, corpo = re.split(r'^---$', texto, flags=re.M)
    meta = {}
    for linha in frontmatter.strip().splitlines():
        chave, valor = linha.split(':', 1)
        valor = valor.strip().strip('"')
        meta[chave.strip()] = int(valor) if valor.isdigit() else valor
    introducao, informacoes = re.split(
        r'^## Informações importantes$', corpo, flags=re.M)
    introducao = introducao.replace('## Introdução', '').strip()
    return meta, introducao, informacoes.strip()

ebooks = [ler_ebook(a) for a in sorted(glob.glob('[0-9][0-9]-*.md'))]
print(len(ebooks))            # 66
print(ebooks[0][0])           # {'titulo': 'Gênesis', 'ordem': 1, ...}
poeticos = [e for e in ebooks if e[0]['secao'] == 3]
```

## Lista dos 66 ebooks

| Ordem | Arquivo | Livro | Testamento | Seção | Capítulos | Palavras (aprox.) |
|---|---|---|---|---|---:|---:|
| 1 | `01-genesis.md` | Gênesis | Antigo Testamento | 1 · Pentateuco | 50 | 41.148 |
| 2 | `02-exodo.md` | Êxodo | Antigo Testamento | 1 · Pentateuco | 40 | 31.176 |
| 3 | `03-levitico.md` | Levítico | Antigo Testamento | 1 · Pentateuco | 27 | 15.932 |
| 4 | `04-numeros.md` | Números | Antigo Testamento | 1 · Pentateuco | 36 | 16.621 |
| 5 | `05-deuteronomio.md` | Deuteronômio | Antigo Testamento | 1 · Pentateuco | 34 | 15.904 |
| 6 | `06-josue.md` | Josué | Antigo Testamento | 2 · Livros Históricos | 24 | 18.035 |
| 7 | `07-juizes.md` | Juízes | Antigo Testamento | 2 · Livros Históricos | 21 | 15.169 |
| 8 | `08-rute.md` | Rute | Antigo Testamento | 2 · Livros Históricos | 4 | 4.006 |
| 9 | `09-1-samuel.md` | 1 Samuel | Antigo Testamento | 2 · Livros Históricos | 31 | 21.475 |
| 10 | `10-2-samuel.md` | 2 Samuel | Antigo Testamento | 2 · Livros Históricos | 24 | 19.547 |
| 11 | `11-1-reis.md` | 1 Reis | Antigo Testamento | 2 · Livros Históricos | 22 | 18.088 |
| 12 | `12-2-reis.md` | 2 Reis | Antigo Testamento | 2 · Livros Históricos | 25 | 16.197 |
| 13 | `13-1-cronicas.md` | 1 Crônicas | Antigo Testamento | 2 · Livros Históricos | 29 | 20.692 |
| 14 | `14-2-cronicas.md` | 2 Crônicas | Antigo Testamento | 2 · Livros Históricos | 36 | 18.526 |
| 15 | `15-esdras.md` | Esdras | Antigo Testamento | 2 · Livros Históricos | 10 | 6.791 |
| 16 | `16-neemias.md` | Neemias | Antigo Testamento | 2 · Livros Históricos | 13 | 8.964 |
| 17 | `17-ester.md` | Ester | Antigo Testamento | 2 · Livros Históricos | 10 | 7.279 |
| 18 | `18-jo.md` | Jó | Antigo Testamento | 3 · Livros Poéticos | 42 | 17.433 |
| 19 | `19-salmos.md` | Salmos | Antigo Testamento | 3 · Livros Poéticos | 150 | 39.520 |
| 20 | `20-proverbios.md` | Provérbios | Antigo Testamento | 3 · Livros Poéticos | 31 | 13.964 |
| 21 | `21-eclesiastes.md` | Eclesiastes | Antigo Testamento | 3 · Livros Poéticos | 12 | 5.891 |
| 22 | `22-cantares-de-salomao.md` | Cantares de Salomão | Antigo Testamento | 3 · Livros Poéticos | 8 | 3.843 |
| 23 | `23-isaias.md` | Isaías | Antigo Testamento | 4 · Profetas Maiores | 66 | 41.040 |
| 24 | `24-jeremias.md` | Jeremias | Antigo Testamento | 4 · Profetas Maiores | 52 | 25.953 |
| 25 | `25-lamentacoes-de-jeremias.md` | Lamentações de Jeremias | Antigo Testamento | 4 · Profetas Maiores | 5 | 5.358 |
| 26 | `26-ezequiel.md` | Ezequiel | Antigo Testamento | 4 · Profetas Maiores | 48 | 19.311 |
| 27 | `27-daniel.md` | Daniel | Antigo Testamento | 4 · Profetas Maiores | 12 | 10.435 |
| 28 | `28-oseias.md` | Oseias | Antigo Testamento | 5 · Profetas Menores | 14 | 5.680 |
| 29 | `29-joel.md` | Joel | Antigo Testamento | 5 · Profetas Menores | 3 | 3.122 |
| 30 | `30-amos.md` | Amós | Antigo Testamento | 5 · Profetas Menores | 9 | 4.561 |
| 31 | `31-obadias.md` | Obadias | Antigo Testamento | 5 · Profetas Menores | 1 | 2.052 |
| 32 | `32-jonas.md` | Jonas | Antigo Testamento | 5 · Profetas Menores | 4 | 2.708 |
| 33 | `33-miqueias.md` | Miqueias | Antigo Testamento | 5 · Profetas Menores | 7 | 3.789 |
| 34 | `34-naum.md` | Naum | Antigo Testamento | 5 · Profetas Menores | 3 | 2.387 |
| 35 | `35-habacuque.md` | Habacuque | Antigo Testamento | 5 · Profetas Menores | 3 | 2.802 |
| 36 | `36-sofonias.md` | Sofonias | Antigo Testamento | 5 · Profetas Menores | 3 | 2.627 |
| 37 | `37-ageu.md` | Ageu | Antigo Testamento | 5 · Profetas Menores | 2 | 2.788 |
| 38 | `38-zacarias.md` | Zacarias | Antigo Testamento | 5 · Profetas Menores | 14 | 6.787 |
| 39 | `39-malaquias.md` | Malaquias | Antigo Testamento | 5 · Profetas Menores | 4 | 4.047 |
| 40 | `40-mateus.md` | Mateus | Novo Testamento | 6 · Evangelhos e Atos | 28 | 21.686 |
| 41 | `41-marcos.md` | Marcos | Novo Testamento | 6 · Evangelhos e Atos | 16 | 13.939 |
| 42 | `42-lucas.md` | Lucas | Novo Testamento | 6 · Evangelhos e Atos | 24 | 24.328 |
| 43 | `43-joao.md` | João | Novo Testamento | 6 · Evangelhos e Atos | 21 | 17.685 |
| 44 | `44-atos-dos-apostolos.md` | Atos dos Apóstolos | Novo Testamento | 6 · Evangelhos e Atos | 28 | 24.248 |
| 45 | `45-romanos.md` | Romanos | Novo Testamento | 7 · Cartas Paulinas | 16 | 8.148 |
| 46 | `46-1-corintios.md` | 1 Coríntios | Novo Testamento | 7 · Cartas Paulinas | 16 | 8.421 |
| 47 | `47-2-corintios.md` | 2 Coríntios | Novo Testamento | 7 · Cartas Paulinas | 13 | 5.806 |
| 48 | `48-galatas.md` | Gálatas | Novo Testamento | 7 · Cartas Paulinas | 6 | 3.995 |
| 49 | `49-efesios.md` | Efésios | Novo Testamento | 7 · Cartas Paulinas | 6 | 4.050 |
| 50 | `50-filipenses.md` | Filipenses | Novo Testamento | 7 · Cartas Paulinas | 4 | 3.512 |
| 51 | `51-colossenses.md` | Colossenses | Novo Testamento | 7 · Cartas Paulinas | 4 | 3.553 |
| 52 | `52-1-tessalonicenses.md` | 1 Tessalonicenses | Novo Testamento | 7 · Cartas Paulinas | 5 | 3.355 |
| 53 | `53-2-tessalonicenses.md` | 2 Tessalonicenses | Novo Testamento | 7 · Cartas Paulinas | 3 | 2.801 |
| 54 | `54-1-timoteo.md` | 1 Timóteo | Novo Testamento | 7 · Cartas Paulinas | 6 | 3.435 |
| 55 | `55-2-timoteo.md` | 2 Timóteo | Novo Testamento | 7 · Cartas Paulinas | 4 | 2.788 |
| 56 | `56-tito.md` | Tito | Novo Testamento | 7 · Cartas Paulinas | 3 | 2.596 |
| 57 | `57-filemom.md` | Filemom | Novo Testamento | 7 · Cartas Paulinas | 1 | 2.107 |
| 58 | `58-hebreus.md` | Hebreus | Novo Testamento | 8 · Cartas Gerais | 13 | 7.721 |
| 59 | `59-tiago.md` | Tiago | Novo Testamento | 8 · Cartas Gerais | 5 | 4.032 |
| 60 | `60-1-pedro.md` | 1 Pedro | Novo Testamento | 8 · Cartas Gerais | 5 | 3.971 |
| 61 | `61-2-pedro.md` | 2 Pedro | Novo Testamento | 8 · Cartas Gerais | 3 | 2.721 |
| 62 | `62-1-joao.md` | 1 João | Novo Testamento | 8 · Cartas Gerais | 5 | 3.948 |
| 63 | `63-2-joao.md` | 2 João | Novo Testamento | 8 · Cartas Gerais | 1 | 1.650 |
| 64 | `64-3-joao.md` | 3 João | Novo Testamento | 8 · Cartas Gerais | 1 | 1.884 |
| 65 | `65-judas.md` | Judas | Novo Testamento | 8 · Cartas Gerais | 1 | 2.169 |
| 66 | `66-apocalipse.md` | Apocalipse | Novo Testamento | 9 · Apocalipse | 22 | 10.587 |

## Observações

- Codificação **UTF-8** em todos os arquivos; não abra como Latin-1.
- As introduções foram elaboradas a partir do *Comentário Bíblico
  Adventista* em linguagem própria e adaptada, capturando as ideias
  principais de cada introdução do comentário; não são reprodução do texto
  original. Em livros que o comentário trata em conjunto (1–2 Samuel,
  1–2 Reis, 1–2 Crônicas, Esdras–Neemias) e em 3 João, a introdução parte do
  material conjunto disponível.
- Alguns trechos das introduções-fonte estavam truncados na extração; nesses
  casos, a organização do livro foi descrita a partir do conteúdo do próprio
  livro, sem acrescentar dados históricos novos.
