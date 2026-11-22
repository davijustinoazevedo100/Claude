# Comerciais Pomar Distribuidora · motion graphics (60 s)

## Versão de Natal

Vídeo: `output/pomar-natal-comercial.mp4` (1920x1080, 60 fps, H.264 + AAC, 60 s). Sem falas: texto na tela e música calma.
Trilha sozinha: `output/trilha-natal.wav` / `.m4a`, um arranjo original de "Noite Feliz" (domínio público, Franz Gruber, 1818)
com caixinha de música, flauta, piano, pad e guizos, em 3/4 a 78 BPM (2 compassos de introdução + 24 da melodia = 60 s).

| Tempo | Cena | Texto na tela |
|---|---|---|
| 0:00 – 0:12 | Céu estrelado com neve; a câmera desce até o pomar coberto de neve ao luar | O Natal chegou ao pomar. |
| 0:12 – 0:23 | A câmera se aproxima da laranjeira: o pisca-pisca acende em "all is bright", as laranjas brilham e a estrela surge no topo | Cada fruta vira enfeite. |
| 0:23 – 0:32 | Um pinheiro nasce de uma caixa da Pomar e as frutas voam até ele no ritmo da música; luzes e uma carambola como estrela | Frutas, verduras e legumes / fresquinhos para a sua ceia. |
| 0:32 – 0:41 | O caminhão da Pomar, decorado com luzes, guirlanda e neve no teto, cruza a cidade iluminada e para diante de uma casa | Levamos o Natal até você. |
| 0:41 – 0:51 | A câmera entra pela janela: mesa da ceia com as frutas caindo no prato, velas e árvore ao fundo | Uma ceia cheia de sabor. |
| 0:51 – 1:00 | Cartão com guirlanda; três bolas de Natal viram as partes do logo original | Feliz Natal / POMAR DISTRIBUIDORA / Boas festas e um próspero Ano Novo! |

Gerar de novo:

```bash
PAGE=natal.html node tools/render.cjs cues tools/cues-natal.json
python3 tools/music_natal.py tools/cues-natal.json output/trilha-natal.wav
PAGE=natal.html node tools/render.cjs video /tmp/natal.mp4 60 3
MUSIC_NAME=trilha-natal bash tools/mux.sh /tmp/natal.mp4 output/trilha-natal.wav output/pomar-natal-comercial.mp4
```

Código: `natal.html` + `js/natal.js` (cenas e caminhão), com neve, estrelas, pisca-pisca e pinheiros em `js/nature.js`.
Fonte do "Feliz Natal": Great Vibes (SIL Open Font License, `assets/fonts/OFL-GreatVibes.txt`).

## Versão original

Vídeo: `output/pomar-distribuidora-comercial.mp4` (1920x1080, 60 fps, H.264 + AAC, 60 s).
Sem narração e sem falas: só texto na tela e uma trilha comercial original, animada (120 BPM).

Também nesta pasta:

- `output/trilha-pomar.m4a` e `output/trilha-pomar.wav`: a trilha sozinha, para usar em outras edições.
- `PROMPTS-OMNI.md`: três prompts para gerar uma versão com IA no Gemini Omni 1.1 Flash.
- `keyframes/`: quadros do comercial para usar como referência de estilo e como último quadro no Omni.

## Roteiro

| Tempo | Cena | Texto na tela | Movimento |
|---|---|---|---|
| 0:00 – 0:10 | Amanhecer no campo | Tudo começa no campo. | Um ponto laranja nasce no horizonte e vira sol com raios; colinas com grama ao vento sobem em camadas, mudas brotam no ritmo da música e pássaros cruzam o céu |
| 0:09 – 0:20 | Pomar | Colhido no ponto certo. | O sol encolhe e vira a primeira laranja de uma laranjeira que cresce; folhas balançam, frutas amadurecem do verde ao dourado e ao laranja e caem numa caixa |
| 0:19 – 0:30 | Variedade | Frutas, verduras e legumes / selecionados com cuidado | Uma folha gigante varre a tela; 14 hortifrútis ilustrados orbitam o texto em profundidade e caem numa caixa vazada amarelo-esverdeada, igual às do galpão |
| 0:29 – 0:38 | Entrega | Da Pomar até sua mesa. | Uma íris abre a estrada; a caixa entra pela porta lateral do caminhão baú da Pomar (com logo, contatos e arte de frutas como o caminhão real), a porta fecha e ele parte |
| 0:38 – 0:43 | Rota | Cuidado em cada entrega. | Mapa com rota desenhada até Mercados, Restaurantes e Hortifrútis |
| 0:42 – 0:48 | Valores | Qualidade, Frota própria, Entrega rápida | O ponto da rota cresce, preenche a tela e vira o primeiro de três círculos com ícones desenhados |
| 0:47 – 1:00 | Assinatura | POMAR DISTRIBUIDORA / Da Pomar até sua mesa. | Os três círculos voam para as formas do logo, que se revela em partes: caule, folhas, crescente |

## Natureza ao vento

Árvores, grama, mudas e partículas são gerados por código em `js/nature.js` e redesenhados a cada quadro:

- um campo de vento único (brisa para a direita com rajadas que atravessam a tela) move tudo junto;
- cada laranjeira tem tronco com raízes e galhos, 15 grupos de folhas e cerca de 1.200 folhas com luz vinda do alto à esquerda;
  as folhas tremulam, os galhos balançam e as laranjas pendem e acompanham o galho;
- a grama é feita de milhares de lâminas que dobram com o vento, em camadas de profundidade (fundo desfocado, primeiro plano escuro);
- as mudas crescem, abrem as folhas no ritmo da música e se curvam ao vento;
- céu em degradê, raios de sol, poeira na luz, pássaros, folhas caindo, nuvens, bokeh e desfoque de profundidade na cena das frutas,
  brilhos de luz (light leaks) nas transições, cintilado nas laranjas que amadurecem, sublinhado em pincel no lema,
  desfoque de movimento (4 subquadros por quadro, obturador de 180°), vinheta suave e granulação leve de filme.

## O logo

O logo é a imagem enviada, sem nenhuma alteração: `assets/logo/logo-original.png` é cópia byte a byte do arquivo original.
Para a revelação final, `tools/logo_parts.py` separa a imagem original em cinco camadas (círculo, crescente, caule e as duas folhas),
mantendo as cores de cada pixel. Somadas, as camadas reproduzem a imagem original exatamente (o script confere isso),
e assim que a revelação termina a imagem inteira é exibida. O fundo do encerramento usa o mesmo cinza claro do arquivo (#F7F7F7).

## Trilha

Composição original com tom de comercial, em Ré maior a 120 BPM (1 compasso = 2 s), sintetizada do zero em `tools/music_comercial.py`:
violão dedilhado e batido, bateria pop leve (bumbo, palmas, estalos, chimbal, chocalho), baixo, piano, glockenspiel com refrão
dobrado por um assobio, whooshes nas transições e um impacto quando o logo se completa (a música para meio tempo antes).
Brotos, frutas, caixas, a porta do caminhão, pinos do mapa, os três valores e o logo caem na batida, usando os tempos exportados da própria animação.
(A trilha calma anterior continua em `tools/music.py`.)
Loudness final de -16 LUFS.

## Como gerar de novo

Requisitos: Node 18+ com Playwright (Chromium), Python 3 com numpy e scipy, ffmpeg.

```bash
cd pomar-comercial
python3 tools/logo_parts.py assets/logo/logo-original.png assets/logo 1.25   # camadas do logo
node tools/render.cjs cues tools/cues.json                                    # tempos da animação
python3 tools/music_comercial.py tools/cues.json output/trilha-pomar.wav     # trilha
BLUR=4 node tools/render.cjs video /tmp/video.mp4 60 3                        # 60 fps com desfoque de movimento
bash tools/mux.sh /tmp/video.mp4 output/trilha-pomar.wav output/pomar-distribuidora-comercial.mp4
```

Para assistir no navegador: sirva a pasta (`npx serve .`) e abra `index.html?play` (clique para tocar a trilha)
ou `index.html?t=24.5` para ver um quadro.

## Créditos

- Ilustrações, animação e trilha: feitas para este comercial, sem bancos de imagem e sem emojis.
- Fonte Outfit (SIL Open Font License, `assets/fonts/OFL-Outfit.txt`).
- GSAP 3.13 (licença padrão gratuita, https://gsap.com/standard-license).
