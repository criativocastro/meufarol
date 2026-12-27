# Personagens do Jogo — pacote final (v11)

Pacote completo dos personagens do jogo de perguntas bíblicas: duas bases
(masculina e feminina), roupas, cabelos, tons de pele, cor dos olhos e expressões, tudo em
**SVG vetorial** no mesmo `viewBox="0 0 534 630.38"`, desenhado em camadas que
se sobrepõem sem nenhum deslocamento. Um único arquivo **`dados.json`** funciona
como o banco de dados do pacote: ele descreve tudo e aponta para os arquivos.

> Este pacote **não traz preços nem valores**. Raridade é só uma classificação
> (`comum`, `raro`, `epico`, `lendario`); quanto cada item custa é decisão do
> sistema do jogo.

## Como as pastas estão organizadas

```
personagens-jogo/
├── dados.json                  ← banco de dados (leia este arquivo)
├── README.md                   ← este guia
├── bases/
│   ├── base-masculina.svg      ← corpo masculino (tom de pele padrão: Parda)
│   └── base-feminina.svg       ← corpo feminino  (tom de pele padrão: Parda)
├── tons-de-pele/
│   ├── masculino/              ← pele-rosada.svg … pele-negra.svg (5 tons)
│   └── feminino/               ← idem
├── cabelos/
│   ├── masculino/
│   │   ├── frente/             ← parte da frente do cabelo (sobre o rosto)
│   │   └── atras/              ← parte de trás (atrás do corpo), quando o estilo tem
│   └── feminino/
│       ├── frente/
│       └── atras/
├── roupas/
│   ├── masculino/
│   │   ├── parte-de-cima/      ← slot "shirt"
│   │   ├── parte-de-baixo/     ← slot "pants"
│   │   ├── peca-unica/         ← slot "clothes" (vestido/túnica: substitui cima+baixo)
│   │   ├── calcados/           ← slot "shoes"
│   │   └── acessorios/         ← slot "accessories" (boné, óculos, escudo, mochila…)
│   └── feminino/               ← mesmas subpastas
├── rosto/                      ← olhos/nariz/boca avulsos (alternativa às expressões)
│   ├── masculino/{olhos,nariz,boca}/
│   └── feminino/{olhos,nariz,boca}/
└── expressoes/
    ├── masculino/              ← normal/medo/alegria/tristeza/vitoria × 5 tons de pele
    └── feminino/               ← idem
```

Nomes de arquivo são estáveis, em minúsculas, sem acentos, com hífens
(ex.: `roupas/feminino/parte-de-cima/moletom-uniaene-moletom-uniaene-amarelo.svg`).
**Não monte caminhos na mão**: o caminho certo de cada peça está no `dados.json`,
sempre relativo à raiz do pacote (`personagens-jogo/`).

## O banco de dados: `dados.json`

Estrutura (todas as listas usam `id` estável como chave):

| Seção | O que contém |
|---|---|
| `metadados` | nome, versão, data, `viewBox`, descrição, totais e observações |
| `ordem_de_camadas` | slots com `z_index`: a ordem de desenho (ver abaixo) |
| `bases` | as 2 bases (`id`, `genero`, `arquivo`, tom de pele padrão) |
| `tons_de_pele` | 5 tons (`slug`, `nome`, `hex`, `arquivos` por gênero, `mapeamento_cores`) |
| `paleta_cabelo` | 5 cores (`slug`, `nome`, `hex`, `sombra_hex`, `destaque_hex`, `sobrancelha_hex`) |
| `paleta_olhos` | 3 cores de olhos (`slug`, `nome`, `hex`, `sombra_hex`, `brilho_hex`, `pupila_hex`, `padrao`) |
| `categorias` | 6 categorias de roupa: `estilo-geral`, `tempos-biblicos`, `soldados`, `esportes`, `profissoes`, `adventista` |
| `conjuntos` | 96 conjuntos completos (48 por personagem): `id`, `nome`, `genero`, `categoria`, `raridade`, `itens` (slot → id do item) |
| `itens` | 619 itens: `id`, `nome`, `genero`, `slot`, `arquivo`, `conjunto_id`, `categoria`, `cores`, `raridade`, `descricao`, `origem` |
| `cabelos` | 26 estilos com `variacoes[]` (uma por cor, com `arquivos` frente/atrás e `item_ids`) |
| `expressoes` | 10 expressões do sistema (5 × 2 personagens) com variações por tom de pele e a animação da piscada |
| `regras` | regras técnicas: cor dos olhos, sobrancelhas, contraste cabelo×pele, fórmulas de sombra/destaque, uso das expressões |

Campos que o sistema vai usar o tempo todo:

- **`itens[].arquivo`** — caminho do SVG da peça.
- **`itens[].slot`** — onde a peça entra (`shirt`, `pants`, `clothes`, `shoes`,
  `accessories`, `hair-front`, `hair-back`, `skin`, `face`, `nose`, `mouth`).
- **`itens[].categoria`** — aba da loja (só roupas têm categoria; cabelo, pele,
  rosto e expressões têm `null`).
- **`conjuntos[].itens`** — mapa slot → id: equipar o conjunto é equipar esses itens.
  O conjunto Moletom UNIAENE traz ainda `variacoes_shirt[]` com as 3 cores da
  peça de cima (off-white, amarelo, azul-marinho).

## Como o jogo monta o personagem

Desenhe as camadas selecionadas **na ordem de `ordem_de_camadas`** (z_index
crescente), todas no mesmo viewBox, sem deslocar nada:

1. `hair-back` (cabelo atrás) — z 1
2. `base` (corpo) — z 2
3. `skin` (tom de pele, se diferente do padrão Parda) — z 3
4. `shoes` (calçado) — z 4 ⚠️ **abaixo** da peça de baixo, para a barra da
   calça/saia/vestido cobrir o topo do sapato
5. `pants` (peça de baixo) — z 5
6. `clothes` (peça única) — z 6 — substitui `shirt`+`pants`
7. `shirt` (peça de cima) — z 7
8. `expressao` — z 8 (ou `face`+`nose`+`mouth`, z 8/9/10 — nunca os dois jeitos juntos)
9. `hair-front` (cabelo à frente) — z 11
10. `accessories` — z 12, por último, sobre o cabelo (boné, chapéu, óculos assentam)

Regras de equipar:

- **Peça única × duas peças:** equipar `clothes` desequipa `shirt` e `pants`, e vice-versa.
- **Tom de pele:** desenhe o arquivo de `tons_de_pele[].arquivos[genero]` no slot
  `skin`, sobre a base. Sem esse item, o personagem fica no tom padrão **Parda**
  (a base já vem nesse tom). Use a mesma variação de tom na expressão (abaixo).
- **Cabelo:** escolha estilo + cor em `cabelos[].variacoes[]` e desenhe
  `arquivos["hair-back"]` (se houver) e `arquivos["hair-front"]`.
- **Sobrancelhas na cor do cabelo:** nas expressões, os 2 primeiros `<path>` de
  `<g id="sobrancelhas">` devem receber `style="stroke:<sobrancelha_hex>"` inline,
  com o `sobrancelha_hex` da cor de cabelo equipada (está em `paleta_cabelo`).
  Nos itens de rosto avulsos (`face`), a regra detalhada está em
  `regras.sobrancelhas` do `dados.json`.
- **Contraste cabelo × pele** é orientação de design, não bloqueio
  (`regras.contraste_cabelo_pele`).
- **Cor dos olhos:** 3 opções em `paleta_olhos` — **Castanho** (`#6B4226`, padrão),
  **Verde** (`#3E7C4F`) e **Azul** (`#3A6EA5`). Não há arquivos por cor: a íris de
  cada expressão e item de rosto vem marcada com `class="iris"` já em Castanho, e o
  jogo recolore na montagem definindo `style="fill:<hex>"` inline nos elementos
  `.iris` do SVG equipado (inline porque a classe CSS dos itens originais venceria
  um atributo `fill=`). Pupila (`.pupila`), pálpebras/cílios (`.palpebra`) e o
  brilho branco não mudam. Vitória e o frame fechado da piscada têm olhos fechados:
  nada a recolorir. Detalhes em `regras.cor_dos_olhos`.

## Expressões (do sistema, não editáveis)

`expressoes[]` traz 5 expressões por personagem — **normal, medo, alegria,
tristeza e vitória** — marcadas com `editavel: false`. Cada arquivo já contém
olhos + sobrancelhas + nariz + boca e **substitui** `face`+`nose`+`mouth`:
desenhe só a expressão, no z 8. Escolha a variação do tom de pele equipado em
`variacoes_tom_de_pele[]` (lábios, nariz e blush já vêm ajustados por tom).

**Piscada (expressão normal):** pisca a cada **4 segundos**. Três jeitos de usar:

1. **Arquivo animado pronto** — `variacoes_tom_de_pele[].arquivos.animado` é um
   SVG com CSS interno que pisca sozinho em loop de 4 s (funciona inline no HTML
   e em `<img>`).
2. **Frames com timer** — troque `aberto` → `meio` → `fechado` → `meio` → `aberto`
   seguindo `expressoes[].animacao.frames` (aberto 0–3700 ms, meio 3700–3760,
   fechado 3760–3920, meio 3920–3980, ciclo de 4000 ms).
3. As outras expressões usam `arquivos.principal` e não piscam.

## Exemplo em JavaScript

```js
const dados = await (await fetch('personagens-jogo/dados.json')).json();
const itemPorId = Object.fromEntries(dados.itens.map(i => [i.id, i]));
const z = Object.fromEntries(dados.ordem_de_camadas.map(c => [c.slot, c.z_index]));

// Escolhas do jogador
const genero = 'feminino', tom = 'caramelo', corCabelo = 'castanho', corOlhos = 'verde';
const conjunto = dados.conjuntos.find(c => c.id === 'fem-adventista-03'); // Moletom UNIAENE
const cabelo = dados.cabelos.find(c => c.genero === genero && c.nome === 'Longo ondulado');
const variacao = cabelo.variacoes.find(v => v.cor === corCabelo);
const expressao = dados.expressoes.find(e => e.genero === genero && e.nome.startsWith('Normal'));
const exprTom = expressao.variacoes_tom_de_pele.find(v => v.tom_de_pele === tom);

const camadas = [
  { slot: 'hair-back', arquivo: variacao.arquivos['hair-back'] },
  { slot: 'base',      arquivo: dados.bases.find(b => b.genero === genero).arquivo },
  { slot: 'skin',      arquivo: dados.tons_de_pele.find(t => t.slug === tom).arquivos[genero] },
  ...Object.entries(conjunto.itens).map(([slot, id]) => ({ slot, arquivo: itemPorId[id].arquivo })),
  { slot: 'expressao', arquivo: exprTom.arquivos.animado }, // pisca sozinho a cada 4s
  { slot: 'hair-front', arquivo: variacao.arquivos['hair-front'] },
].filter(c => c.arquivo).sort((a, b) => z[a.slot] - z[b.slot]);

// Cor dos olhos: ao embutir o SVG da expressão/rosto inline, recolora a íris
const hexOlhos = dados.paleta_olhos.find(c => c.slug === corOlhos).hex;
function aplicarCorDosOlhos(svgInline) {
  svgInline.querySelectorAll('.iris').forEach(el => el.style.fill = hexOlhos);
}

// Desenhe cada SVG sobreposto no mesmo viewBox (ex.: <img> absolutos, ou inline)
for (const c of camadas) {
  const img = document.createElement('img');
  img.src = 'personagens-jogo/' + c.arquivo;
  img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  palco.appendChild(img);
}
```

## Exemplo em Python (ler o banco e listar a loja)

```python
import json, collections
dados = json.load(open('personagens-jogo/dados.json', encoding='utf-8'))

# Conjuntos por categoria e gênero (abas da loja)
loja = collections.defaultdict(list)
for c in dados['conjuntos']:
    loja[(c['categoria'], c['genero'])].append(c['nome'])
for chave in sorted(loja):
    print(chave, len(loja[chave]), 'conjuntos')

# Caminho do arquivo de um item pelo id
item = next(i for i in dados['itens'] if i['id'] == 'masc-conjunto-01-shirt')
print(item['nome'], '->', 'personagens-jogo/' + item['arquivo'])
```

## Convenções

- **Ids** são estáveis e únicos (`masc-conjunto-01-shirt`, `fem-cabelo-03-preto-front`,
  `expressao-feminino-vitoria`…): use o id como chave no seu banco, nunca o nome.
- **Gênero** é `masculino` ou `feminino` em tudo; itens de um gênero só equipam
  na base do mesmo gênero.
- **Cores** de cada item estão em `cores[]` (hex), úteis para pintar a interface
  da loja na cor da peça.
- **Raridade** (`comum`/`raro`/`epico`/`lendario`) é só classificação visual;
  preços são definidos pelo sistema do jogo.
- Os SVG são leves (média de ~2 KB): carregue só as camadas equipadas e as
  miniaturas da categoria aberta na loja.

## Totais do pacote

96 conjuntos · 619 itens · 6 categorias · 26 estilos de cabelo × 5 cores ·
5 tons de pele · 3 cores de olhos · 10 expressões (com variações por tom) · 701 arquivos SVG.
