# FantasyCast+

Um FantasyCast melhor para ligas de **ESPN Fantasy Basketball** (categorias H2H): placar ao vivo do seu confronto, figurinhas dos jogadores, projeção e chance de vencer a semana, chance de playoff, planejador de escalação e streaming, caçador de trocas, mural de movimentações da liga, notícias e muito mais — tudo numa tela só, rodando no seu próprio PC.

Não precisa instalar Node, Python nem nada: o servidor é um script do PowerShell que já vem no Windows, e os dados da sua liga chegam por uma extensão do Chrome que usa o seu login da ESPN.

## Como funciona

```
Chrome (logado na ESPN)                 Seu PC
┌──────────────────────────┐   dados   ┌───────────────────────────┐    ┌──────────────────────┐
│ Extensão FantasyCast+    │ ────────► │ server.ps1 (localhost:8787)│ ◄──│ index.html no navegador│
│ Bridge (pasta extensao/) │           │ guarda e serve os dados    │    │ (o app)               │
└──────────────────────────┘           └───────────────────────────┘    └──────────────────────┘
```

- **Extensão (`extensao/`)**: busca a liga na ESPN usando a sua sessão do Chrome (nenhum cookie é lido ou copiado) e manda pro servidor local a cada 15–30 s. Também traz médias, jogadores livres e movimentações da liga.
- **Servidor (`server.ps1`)**: PowerShell puro, escuta em `http://localhost:8787`, guarda os dados recebidos e serve o app. Guarda em `historico/` a chance de vencer ao longo da semana.
- **App (`index.html`)**: um arquivo só, sem build.

## Instalação

1. **Baixe** este repositório (botão *Code → Download ZIP*) e extraia, por exemplo, em `Documentos\FantasyCast`.
2. **Configure a liga**: copie `config.example.json` para `config.json` e coloque o ID da sua liga (está na URL do fantasy: `...fantasy.espn.com/basketball/league?leagueId=`**`123456789`**), a temporada e o número do seu time.
3. **Instale a extensão no Chrome**:
   - abra `chrome://extensions`
   - ligue o **Modo do desenvolvedor** (canto superior direito)
   - clique em **Carregar sem compactação** e escolha a pasta `extensao`
   - na primeira vez o Chrome pode pedir permissão de "rede local": permita.
4. **Abra o app**: dê dois cliques em `iniciar.bat`. Ele liga o servidor, abre uma aba da sua liga na ESPN (pra atualizar mais rápido) e abre o FantasyCast+ em `http://localhost:8787`.
   - Deixe a janela do `iniciar.bat` aberta (pode minimizar) e o Chrome logado na ESPN.

> Dica: crie um atalho do `iniciar.bat` na área de trabalho com o ícone `fantasycast.ico`.

## Telas

- **Home** — seu confronto, o que fazer agora (escalação, contratações, jogadores bons soltos), resumo da noite anterior e recomendações.
- **FantasyCast** — placar ao vivo categoria por categoria, figurinhas de todos os jogadores, jogos da NBA do dia e os outros confrontos.
- **Liga** — classificação com chance de playoff, ranking por categoria, prêmios da semana e mural de movimentações.
- **Mercado** (tecla M) — quem melhoraria seu time: livres e jogadores dos outros times, com filtro por categoria e período, e um montador de troca com as cartas de quem sai e quem chega.
- **Planejamento** — escalação ideal (respeitando posições), planejador dia a dia, streaming e prévia da próxima semana.
- **Análise** — histórico por categoria, relatório do adversário, confronto direto e sua temporada em gráfico.

Clique em qualquer jogador para abrir a ficha (médias, últimos jogos, notícias) e em qualquer time para o raio-x. Atalhos de teclado: aperte `?` no app.

Modo claro e escuro no botão de sol/lua (ou tecla `D`).

## Privacidade

- O app roda só no seu PC (`localhost`). Nada é enviado para servidores de terceiros.
- A extensão usa a sessão do Chrome para falar com a ESPN; ela **não lê nem guarda** os cookies `espn_s2`/`SWID`.
- `config.json`, `historico/` e `logos/` ficam fora do Git (veja `.gitignore`).
- Nada é alterado na ESPN: os botões "na ESPN" só abrem a página certa para você agir.

## Requisitos

- Windows 10/11 (PowerShell 5.1, já incluso)
- Google Chrome com login na ESPN
- Uma liga de ESPN Fantasy Basketball

---

Projeto pessoal, não afiliado à ESPN ou à NBA.
