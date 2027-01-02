# Vídeo da janela Novidades

Código do vídeo de 30 segundos que toca na janela "O que mudou no Courtside". Feito em Remotion 4, 1280 × 720, 30 quadros por segundo, sem áudio.

## Onde fica cada coisa

- `src/theme.ts`: cores do tema escuro do app, fontes (Geist e Geist Mono) e a duração de cada cena no objeto `D`. A soma tem de dar 900 quadros.
- `src/ui.tsx`: fundo, logo, cartão e a moldura de cena (título em cima, peça no meio, legenda embaixo).
- `src/scenes/`: uma cena por arquivo. `Abre.tsx` tem a abertura e o fecho, que mostram a mesma logo no mesmo lugar para o loop emendar.
- `src/Video.tsx`: a ordem das cenas.

## Como gerar

```bash
npm install
```

Para ver e editar no navegador:

```bash
npx remotion studio
```

Para gerar o vídeo:

```bash
npx remotion render Novidades out/novidades.mp4 --codec=h264 --crf=20 --pixel-format=yuv420p --muted
```

Para deixar o arquivo pronto para a web (começa a tocar antes de baixar inteiro):

```bash
ffmpeg -i out/novidades.mp4 -c copy -an -movflags +faststart 2026-12-22.mp4
```

Para gerar a capa:

```bash
npx remotion still Novidades 2026-12-22.jpg --frame=40 --image-format=jpeg --jpeg-quality=88
```

O vídeo e a capa publicados ficam neste repositório, na pasta `novidades/`, com a data da versão no nome.

## Um vídeo por versão

Cada versão com vídeo tem a sua composição no `src/Root.tsx`:

- `Novidades`: versão 2.0.0, Jogo honesto (22/12/2026). Arquivos `novidades/2026-12-22.mp4` e `.jpg`.
- `Novidades210`: versão 2.1.0, Prancheta. As cenas ficam em `src/v210/Cenas.tsx`, com as durações no objeto `D2`; a abertura e o fecho são os mesmos do primeiro vídeo. Arquivos `novidades/2026-12-22.4.mp4` e `.jpg` (o nome segue o `id` da versão em `RELEASES`). A capa é o quadro 190.

- `Novidades270`: versão 2.7.0, Jogada ensaiada. As cenas ficam em `src/v270/Cenas.tsx`, com as durações no objeto `D3`; a abertura e o fecho são os mesmos. São seis cenas: Planejamento em três visões, Próxima jogada na Home, Streaming olha 100 livres, Mercado na tela inteira, A troca abre numa janela e E tem mais. Arquivos `novidades/2026-12-30.mp4` e `.jpg`. A capa é o quadro 310.
- `Novidades290`: versão 2.9.0, Ginásio novo. As cenas ficam em `src/v290/Cenas.tsx`, com as durações no objeto `D4`; a abertura e o fecho são os mesmos, e o fundo vai sem o brilho roxo, que saiu do app. São cinco cenas: Letra maior no celular, Mesa do Ao vivo mais curta, Liga e Home no celular, Números de placar e Notícias mais diretas. Arquivos `novidades/2027-01-02.mp4` e `.jpg`. A capa é o quadro 670. O MP4 foi comprimido de novo no ffmpeg com `-crf 24`, pra ficar em 2,3 MB.

Para gerar o da 2.1.0, o da 2.7.0 ou o da 2.9.0, troque `Novidades` por `Novidades210`, `Novidades270` ou `Novidades290` nos comandos acima.

Na janela de Novidades do app, só toca o vídeo que está à vista, e um por vez.

## Vídeo novo para outra versão

Troque os textos e os números nas cenas, ajuste as durações em `D` e gere de novo. Os números da versão de 22/12/2026 vieram da semana 10 da liga (Estreiters contra Bulls).
