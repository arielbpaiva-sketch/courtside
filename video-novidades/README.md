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

O vídeo e a capa publicados ficam no repositório `courtside`, na pasta `novidades/`, com a data da versão no nome.

## Vídeo novo para outra versão

Troque os textos e os números nas cenas, ajuste as durações em `D` e gere de novo. Os números da versão de 22/12/2026 vieram da semana 10 da liga (Estreiters contra Bulls).
