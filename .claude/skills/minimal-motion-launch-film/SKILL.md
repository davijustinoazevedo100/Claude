---
name: minimal-motion-launch-film
description: Cria do zero um filme de lançamento de produto em motion graphics minimalista, preto e branco sobre fundo branco, no estilo do anúncio "The X Subscription" da xAI - painéis de contorno fino com recortes ampliados do logo, transições de canto com guias tracejadas, escada de painéis que vira ícones sólidos, títulos cujo espaço entre palavras se fecha - com cenas de uso em estilo gravação de tela (sem pessoas e sem falas) e trilha e efeitos sonoros sintetizados e sincronizados com a imagem. Use quando pedirem anúncio, teaser, launch video, vídeo de apresentação de produto, "no estilo do vídeo da xAI", motion graphics bonitos, fluidos, em preto e branco, a partir dos logos do usuário. English - minimalist black-and-white product launch film, outline-panel motion graphics, screen-recording style demos, synthesized score. Não serve para editar vídeo gravado (para isso use motion-graphics-edit).
---

# Filme de lançamento minimalista P&B (estilo xAI)

Receita completa, extraída de um projeto real de 3 minutos (Opium 5 + Drear + IAC, da Gravity.Ai), para
reproduzir o mesmo acabamento com outros produtos. A implementação de referência está em `drear-ad/` neste
repositório; copie a pasta e adapte, em vez de começar do zero.

## 0. Princípios

1. **Tudo é função do tempo.** Um único `renderFrame(t)` desenha o quadro em `t` segundos. Sem `Date`, sem
   `Math.random` na renderização (use gerador com semente), sem estado entre quadros. É isso que permite
   renderizar quadro a quadro, sincronizar o áudio e revisar qualquer instante.
2. **A linha do tempo é um objeto (`window.CUES`)** lido pelo gerador de áudio. Quem desenha um evento registra
   o tempo dele (tecla, clique, pop, check, whoosh...). O som nunca é posicionado "de olho".
3. **Geometria vetorial limpa.** Os recortes ampliados dos logos exigem curvas perfeitas em qualquer zoom.
4. **Estilo é restrição.** Só preto, branco e dois cinzas. Nenhum degradê, sombra ou cor.
5. **Não copie a marca de ninguém.** Reproduza o estilo, não os logos, a fonte licenciada nem a música da xAI.

## 1. Intake (decida antes de codar)

- Produtos, ordem e duração de cada ato (padrão: 30 s de apresentação + 30 s de uso por produto) e o cartão
  final com a frase de encerramento.
- Logos do usuário (PNG). Se a mascote tem olhos, eles viram personagem (piscam, olham, quicam).
- Nomes exatamente como o usuário escreveu. Se houver inconsistência (ex.: "Orion" e "Opium"), use o que mais
  aparece, centralize os nomes em constantes e **avise** no fim. Palavra estranha ("Introducional")? Mantenha e avise.
- "Sem pessoas e sem falas": as cenas de uso viram gravação de tela, só cursor, teclado e resultado.
- Texto das demos (perguntas, comandos, dados) é invenção sua: diga isso e deixe fácil de trocar.

## 2. Bíblia visual (valores medidos na referência)

Referência: 1920x1080, 10 s, 30 fps, fundo branco, áudio −14,4 LUFS / pico −1,7 dBFS.

| Elemento | Valor |
|---|---|
| Fundo | `#FFFFFF` |
| Painel | preenchimento `#FBFBFB`, traço `#000` de 2 px, cantos de 6 px |
| Guia tracejada | `#CACACA`, 2 px, traço 10 / vão 10, contorna o quadrado "cheio" durante transições |
| Painel principal | quadrado 720x720 em x 600–1320, y 180–900 (centralizado) |
| Título | grotesca regular, ~92–97 px, espaçamento −1,2 %, centrado em y = 540 |
| Cinza de apoio | `#8A8A8A` texto secundário, `#DEDEDE` linhas, `#EFEFEF` trilhos |
| Fontes | Inter Display (títulos), Inter (UI), JetBrains Mono (código); todas OFL |

Em **cenas de app** o código de cores é: seleção = pílula preta com texto branco; ativo = traço preto;
inativo = cinza; concluído = check preto; progresso = barra fina preta sobre trilho `#EFEFEF`.

## 3. Vocabulário de movimento

Easings usados (nunca linear): `ioExpo` para entradas grandes, `outExpo` para textos, `ioCubic` para
deslocamentos, `outQuart` para itens de lista, `inBack` para colapsos, e mola amortecida para "pops".

```js
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const E = {
  outCubic: (x) => 1 - (1 - x) ** 3,
  ioCubic: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  outQuart: (x) => 1 - (1 - x) ** 4,
  ioQuart: (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2),
  outExpo: (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x)),
  ioExpo: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2),
  inBack: (x, s = 1.70158) => (s + 1) * x ** 3 - s * x * x,
};
const spring = (x, f = 2.2, z = 0.28) => x <= 0 ? 0 :
  1 - Math.exp(-z * 2 * Math.PI * f * x) * Math.cos(2 * Math.PI * f * Math.sqrt(1 - z * z) * x);
```

**3.1 Título com o espaço que fecha.** Abre com "Introducing Produto" e o espaço entre as palavras
começa largo e fecha com `outExpo` em ~0,7 s: `gap = (1 - outExpo(seg(t,t0,t0+0.7))) * 1.05 * fontSize`.

**3.2 O painel cresce do canto inferior esquerdo** e apaga o título. Começa como um quadradinho abaixo do
título e cresce até 720 px ancorado no canto (o conteúdo escala junto):
`s = S*(0.95*ioExpo(seg(t,t0,t0+1.05)) + 0.05*outCubic(seg(t,t0+0.8,t0+1.7)))`. O título só aparece onde o painel
ainda não passou (clip `evenodd`) e some por fade quando o painel passa de 72 %.

**3.3 Transição de canto (o gesto assinatura).** Um quadrado novo cresce do canto inferior esquerdo enquanto o
antigo encolhe até o canto superior direito; uma guia tracejada mostra o quadrado cheio:
`u = 0.93*ioExpo(seg(t,ts,ts+0.7)) + 0.07*outCubic(seg(t,ts+0.55,ts+1.15))`, novo = `S*u` ancorado embaixo à
esquerda, antigo = `S*(1-u)` ancorado em cima à direita. Quatro a cinco recortes em sequência, cada vez mais rápidos (intervalos de 1,5 s, 1 s, 0,5 s).

**3.4 Recortes ampliados.** Cada painel mostra um pedaço de um logo ou letra gigante, só em **contorno**, com
rotação de −12° a +12° e zoom lento (2–6 % por segundo). Escolha trechos que não se reconheçam à primeira vista
(a curva de uma letra, o pescoço de um braço do logo, um olho).

**3.5 Escada e conversão.** Quatro painéis em diagonal (passo ~145 px, ~243 px de lado, sobrepostos) mostram
versões do logo ("família"). Depois cada painel vira o **ícone sólido**, do canto superior direito para o
inferior esquerdo, com 0,25 s de intervalo, voando para uma fila horizontal. A fila contrai e os ícones se
fundem numa única marca com pop de mola.

**3.6 Movimento assinatura derivado do logo.** Pergunte o que o logo significa e anime isso (o logo da Gravity
tem 4 lóbulos: eles se soltam, orbitam em espiral com órbitas tracejadas e voltam, ideia de gravidade). Para
um logo de plugin, o encaixe de uma peça; para um agente, olhos que seguem a tarefa.

**3.7 Palavras soltas.** "Think. Reason. Code. Create.", uma por segundo, grandes (~150 px), com o espaçamento
entre letras assentando de +14 % para −1,5 % em 0,55 s e um empurrão de escala de 2,5 %.

**3.8 Lockup, colapso e passagem de bastão.** Logo (mola) + nome deslizando de trás do logo (clip) + "by Marca"
miúdo. Depois o conjunto **colapsa num ponto** (`inBack`) e o ato seguinte nasce desse ponto com mola. Entre uma
demo e o ato seguinte, a janela também colapsa para o ponto onde o próximo elemento aparece.

**3.9 Mascote com olhos.** Piscar a cada 3–5 s (0,2 s, olhos fecham a 90 %), olhar na direção de onde algo
acontece (deslocar os olhos ~42 % da largura e 16 % da altura), squash and stretch de 6–14 % ao quicar quando
uma tarefa termina, nunca piscar no meio de um quique. Na demo, o mascote vira o "avatar" do agente na barra
lateral e os olhos seguem o painel onde acabou de acontecer algo.

**3.10 Encerramento.** Push-in lento de 2–3 % durante o cartão final; a frase de fechamento usa o título que
fecha o espaço; produtos e plugins orbitam e caem na marca principal ("Anything with Marca").

## 4. Roteiro-modelo de um ato de apresentação (30 s)

| t | Evento |
|---|---|
| 0,3 | "Introducing Produto" (espaço fecha) |
| 2,5 | painel cresce do canto e apaga o título |
| 4,5 / 6 / 7 / 7,5 | quatro transições de canto com recortes |
| 8 → 10,5 | escada de 4 painéis → ícones sólidos (de cima à direita para baixo à esquerda) |
| 12 | fila contrai e funde na marca única (pop) |
| 13 → 16 | frase de apoio ("A new family of models") |
| 16,6 → 21,6 | movimento assinatura (órbita) |
| 22 → 26 | quatro palavras soltas |
| 26 → 29,3 | lockup; colapso em ponto em 29,3 |

Ato de demo de 30 s logo depois. O ato do produto 2 repete a estrutura com variações (mascote, grade de
ícones de tarefas no lugar da escada, frases próprias).

## 5. Cenas de uso (gravação de tela, sem pessoas nem falas)

Janela de app 1520x860 em (200,110), canto de 14 px, traço preto 2 px, barra superior de 68 px. A janela
**cresce do canto inferior esquerdo** como os painéis e, ao sair, colapsa num ponto.

- **Cursor**: seta preta com contorno branco; caminho por Bézier quadrática com arqueamento de ±14 % da
  distância e `ioCubic`; clique = ondulação de 0,5 s; some (`vis: 0`) quando as mãos estão no teclado.
- **Digitação**: tempos por tecla com semente, 11–26 caracteres por segundo, fator 0,55–1,45, +25 % no espaço,
  +0,17 s depois de pontuação; cursor de texto pisca a cada 0,5 s e fica fixo enquanto digita.
- **Resposta do modelo**: indicador "Thinking..." com a marca do produto girando; depois as palavras entram
  uma a uma (~0,07 s) com fade de 0,16 s; o título só aparece quando há resposta.
- **Painel de resultado** cresce do canto: diagrama que se constrói por etapas (grade, massa, raios, imagens),
  depois aba de código (linhas a 0,3 s, realce só com negrito e cinzas) e aba de execução (simulação).
- **Agente multitarefa**: tarefa digitada, plano com itens que entram a cada 0,28 s, quatro painéis que
  trabalham ao mesmo tempo (cada um com barra de progresso, ritmo de trabalho esticado ~1,5x para ler), o
  mascote olha para o painel que acabou de mudar, checks, cartão-resumo e botão de aprovar.
- **Demo guiada por teclado**: mostre as teclas apertadas em "keycaps" embaixo da janela (⌘K, ↓, esc, tab, ↵).
  Comandos rápidos com autocompletar em cinza claro.
- **Conteúdo plausível e coerente**: o resultado de uma etapa alimenta a seguinte (o arquivo exportado no
  Figma é o anexo do e-mail e a imagem postada no Slack).
- Para simulações de brinquedo, calibre a física para parecer certa (desvio da luz ~`16/r³`, não 1400) e
  mova todas as frentes de onda com a mesma velocidade.

## 6. Logos para vetor

Nunca vetorizar às cegas. Ajuste primitivas e **meça o erro**:

- Nuvem/mascote feita de arcos: detectar os entalhes côncavos pelo ângulo de giro do contorno em 4x, ajustar
  um círculo por mínimos quadrados em cada trecho (IoU de 99,5 % com a imagem) e fazer a união; olhos viram
  "estádios" (pílulas).
- Marca com lóbulos e pescoços: círculo central + lóbulos (círculos) + pescoço como Bézier cúbica ajustada
  (`scipy.optimize.least_squares`) ao perfil de meia-largura medido, tangente ao lóbulo (erro máx. 0,29 px).
- Logo irregular: `findContours` em 4x, simplificar e ajustar Béziers, e sempre validar com uma imagem de
  diferença (vermelho = só no original, azul = só no ajuste).
- Em runtime, unir/subtrair com paper.js, exportar `pathData` para `Path2D` **em espaço unitário** (altura 1):
  o mesmo caminho serve para contorno e preenchimento em qualquer escala. Preencher com `evenodd`.
- Ícones de tarefa e de plugin são feitos com cápsulas, polilinhas, retângulos arredondados e booleanas, em
  caixa de 100 unidades. Versões simplificadas e monocromáticas, nunca os logos oficiais.

## 7. Arquitetura de render

```
src/index.html   carrega paper.js + shapes.js + geometry.js + anim.js + demos.js + (atos extras)
src/anim.js      easings, painel, guia, texto, atos de apresentação, linha do tempo T, window.FX, renderFrame
src/geometry.js  booleanas -> Path2D (logos, ícones, plugins)
src/demos.js     cenas de uso; exporta window.UI (kit de interface)
src/<ato>.js     ato extra: setup() registra tempos em T, intro(t), demo(t), final(t)
render.mjs       Playwright + Chromium -> PNG por quadro -> ffmpeg (video | sheet | stills | cues)
tools/fit_shapes.py   ajuste vetorial dos logos
audio/soundtrack.py   trilha e SFX a partir de build/cues.json;  audio/normalize.sh
build.sh         encadeia tudo
```

- Fontes carregadas com `FontFace` e aguardadas antes de qualquer quadro; Chromium com
  `--allow-file-access-from-files`.
- Captura por `canvas.toDataURL('image/png')` (~20 ms, mais rápido que screenshot), em `image2pipe` para o
  ffmpeg: `-c:v libx264 -preset slow -crf 14 -tune animation -pix_fmt yuv420p`, cores BT.709,
  `+faststart`, AAC 256 kbps. 60 fps; leva ~1 s de render por segundo de filme.
- Cada ato novo: um arquivo que registra seus tempos em `T`, expõe `intro/demo/final` e é chamado no fim de
  `renderFrame`. Ao aumentar a duração, ajuste `DURATION` e o `poster` do `build.sh`.
- Nomes ficam em constantes (`MODEL`, `PRODUCT`, `BRAND`, `NAME`); trocar o nome = trocar uma linha.

## 8. Trilha e efeitos (síntese própria, numpy + scipy)

- 120 BPM (batida = 0,5 s), tonalidade maior (Ré); **o último ato sobe um tom** (Mi maior) para dar sensação de
  subida, e se houver mais atos continue subindo.
- Instrumentos: piano elétrico FM (dois pares de operadores, "tine" 1:14), pad com 7 serras PolyBLEP
  desafinadas e passa-baixas (1,3–1,9 kHz), plucks de serra filtrados, baixo seno + serra com `tanh`, kick
  (varredura 47 + 135·e^(−t/0,032) Hz + clique), clap de 4 estouros, hats por soma de quadradas metálicas,
  shaker, rim.
- Efeitos: impacto (seno que cai + estalo de ruído), whoosh (ruído filtrado com varredura), riser (ruído +
  tom), downlifter, brilho (notas agudas aleatórias), sinos FM (razão 3,5), pop (queda de afinação), gulp.
- **Foley de interface** sincronizado: tecla (clique agudo + corpo de ruído + "thock"; espaço mais grave),
  soltar tecla, clique de mouse (duplo), envio (whoosh + pop), check (sino), painel que começa (whoosh).
- Barramentos (pad, teclas, plucks, baixo, bateria, fx, foley, reverb, eco), sidechain do kick (camas −32 %,
  baixo −60 %, τ 0,11 s), chorus + trêmolo nas teclas, eco ping-pong de 375 ms, reverb sintético de 2,4 s,
  compressor de cola e saturação `tanh` na master.
- Arranjo que **cresce com a cena**: demo começa com piano calmo que deixa espaço para as teclas, cada painel
  que começa acrescenta uma camada; vinheta de 4 notas no piano que volta no título, na assinatura e no final.
- Master: normalização em duas passadas para **−14 LUFS / −1,5 dBTP** (`loudnorm`). Duração do áudio = do vídeo.

## 9. Verificação (você não ouve o áudio, mede)

1. `node render.mjs sheet prévia.png t0 t1 36 --cols 6 --scale 0.2` para cada ato e ler o resultado.
2. `node render.mjs stills pasta/ t1 t2...` e ler quadros em resolução total nos momentos críticos.
3. Depois do MP4: `ffmpeg -ss T -t D -i out.mp4 -vf "fps=12,scale=320:-1,tile=6x3" ...` nas transições entre atos.
4. `ffprobe` (duração do vídeo = do áudio, 1080p, 60 fps) e `ebur128` (−14,0 LUFS, pico ≤ −1,2 dBFS).
5. Equilíbrio espectral por seção contra a referência (graves fortes, presença em 500 Hz–2 kHz), RMS a cada 4 s,
   espectrograma, e altura do transiente das teclas acima do piso de 3 kHz (mediana ≥ ~14 dB).
6. Diga ao usuário, claramente, que o áudio foi conferido por medição e peça para ouvir antes de publicar.

## 10. Armadilhas que já apareceram

- Sobra do título à direita do painel: usar clip `evenodd` + fade, não só cobrir.
- Chips/ícones "pulando" quando outro entra: calcule o layout final primeiro e reserve os slots.
- Textos colidindo na passagem entre telas: troque com fade curto e posições diferentes.
- Ícones de contorno ilegíveis em tamanho pequeno: use 2 px de traço fixo, escalando o caminho, não o traço.
- Física de brinquedo "caindo na massa": calibre, e anime frentes de onda por comprimento de arco.
- Wordmark "emergindo" por cima do mascote: recorte o texto à direita do mascote enquanto ele ainda anda.
- Legendas de cartão cortadas ou sobrepostas: meça com `measureText` e posicione pelo centro da altura de caixa
  alta (`cy + 0.36*size`).
- Timelines hard-coded em segundos absolutos quebram ao inserir um ato: use uma tabela `T` e derive o resto.
- Gerar vídeo longo de uma vez demora: itere com `--from/--to` e só renderize tudo no fim.

## 11. Entrega

- `README` com roteiro por tempo, valores do estilo, como rodar e como trocar os nomes.
- Commit na branch designada, push, enviar o MP4 ao usuário e resumir em português claro.
- Sempre dizer: o que foi inventado (textos das demos, logo que o usuário não mandou), o que foi escolhido por
  ambiguidade (nomes), o que não foi verificado (áudio), riscos de marca (glifos de terceiros: avisar para
  checar as regras de uso antes de publicar) e que a fonte da referência foi substituída por uma livre.

## 12. Como reutilizar `drear-ad/`

1. Copie a pasta e troque `assets/*.png` pelos logos do novo produto.
2. Rode `tools/fit_shapes.py` (para logos diferentes, escreva o ajuste seguindo a seção 6) e confira a imagem de
   diferença.
3. Ajuste as constantes de nome e a tabela `T` em `src/anim.js`; escreva as demos em `src/demos.js` e atos
   extras em `src/<ato>.js`.
4. `./build.sh` (logos, linha do tempo, trilha, render). Revise conforme a seção 9 antes de entregar.
