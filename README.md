# FantasyCast+ / Courtside

Um FantasyCast melhor para ligas de **ESPN Fantasy Basketball** por categorias (H2H Each Category ou Most Categories). Mostra o placar ao vivo do seu confronto categoria por categoria, figurinhas dos jogadores, projeção e chance de vencer a semana, chance de playoff, escalação ideal, mercado de livres e trocas, mural de movimentações e notícias da liga, tudo numa tela só.

O app se chama **Courtside**. Ele é um arquivo só (`index.html`, sem build) que roda de dois jeitos:

| | No seu PC | No site (Courtside) |
|---|---|---|
| Onde | `http://localhost:8787` | GitHub Pages, repositório [`courtside`](https://github.com/arielbpaiva-sketch/courtside) |
| De onde vêm os dados | Extensão do Chrome, com o seu login da ESPN | Direto da API pública da ESPN, sem login |
| Liga | Qualquer liga sua, inclusive privada | Só liga **visível ao público** |
| Abas | Todas | Home, Ao vivo, Mercado e Análise funcionando; Liga e Planejamento com selo *work in progress* |

Este repositório (`fantasycast-plus`) é onde o app é desenvolvido. O repositório `courtside` só guarda as cópias publicadas.

## Como funciona no PC

```
Chrome (logado na ESPN)                 Seu PC
┌──────────────────────────┐   dados   ┌────────────────────────────┐    ┌───────────────────────┐
│ Extensão FantasyCast+    │ ────────► │ server.ps1 (localhost:8787)│ ◄──│ index.html no navegador│
│ Bridge (pasta extensao/) │           │ guarda e serve os dados    │    │ (o app)                │
└──────────────────────────┘           └────────────────────────────┘    └───────────────────────┘
```

- **Extensão (`extensao/`)**: busca a liga na ESPN usando a sessão do Chrome (nenhum cookie é lido ou copiado) e manda pro servidor local a cada 15 a 30 s. Também traz médias, jogadores livres, movimentações da liga e os escudos personalizados dos times, que a ESPN só mostra pra quem está logado. Se a ESPN começar a bloquear os pedidos, ela pausa sozinha e o app avisa.
- **Servidor (`server.ps1`)**: PowerShell puro, sem Node nem Python. Escuta em `http://localhost:8787`, guarda os dados recebidos e serve o app. Guarda os escudos em `logos/` e, em `historico/`, a chance de vencer ao longo da semana (o gráfico da Home).
- **App (`index.html`)**: HTML, CSS e JavaScript num arquivo só.

### Instalação

1. **Baixe** este repositório (botão *Code → Download ZIP*) e extraia, por exemplo, em `Documentos\FantasyCast`.
2. **Configure a liga**: copie `config.example.json` para `config.json` e coloque o ID da sua liga (está na URL do fantasy: `...fantasy.espn.com/basketball/league?leagueId=`**`123456789`**), a temporada e o número do seu time. Isso também pode ser feito depois, no ⚙ do app.
3. **Instale a extensão no Chrome**:
   - abra `chrome://extensions`
   - ligue o **Modo do desenvolvedor** (canto superior direito)
   - clique em **Carregar sem compactação** e escolha a pasta `extensao`
   - na primeira vez o Chrome pode pedir permissão de "rede local": permita.
4. **Abra o app**: dê dois cliques em `iniciar.bat`. Ele liga o servidor, abre uma aba da sua liga na ESPN (pra atualizar mais rápido) e abre o app em `http://localhost:8787`.
   - Deixe a janela do `iniciar.bat` aberta (pode minimizar) e o Chrome logado na ESPN.

> Dica: crie um atalho do `iniciar.bat` na área de trabalho com o ícone `fantasycast.ico`.

## Como funciona no site

Quando o `index.html` é aberto fora de `localhost` (ou com `?web=1`), ele entra no **modo web**:

- não usa servidor nem extensão: lê a liga direto da API pública da ESPN (`lm-api-reads.fantasy.espn.com`) e os jogos da NBA do `site.api.espn.com`;
- na primeira visita pede o link da liga e o time, e guarda a escolha só no aparelho. O link `…/courtside/?liga=123456789` já chega com a liga preenchida; sem nada, abre a liga padrão (`DEFAULT_LEAGUE` no código);
- se a liga for privada, explica como o comissário deixa ela visível ao público (*LM Tools → Basic Settings → Make League Viewable to Public*);
- os escudos personalizados vêm da pasta `escudos/` do repositório `courtside`, uma cópia do `logos/` do PC. Sem o escudo, aparece a sigla do time;
- funciona no celular e pode ser instalado na tela de início (tem manifest e service worker). No app instalado, que não tem o gesto do navegador, puxar a página pra baixo recarrega com a versão mais nova (o app busca o `index.html` direto da rede antes, porque o site manda a página com cache de 10 min).

### Versão divulgada e versão de teste

O site tem duas cópias do mesmo `index.html`:

- **Raiz** (`…/courtside/`): a versão divulgada. Home, Ao vivo, Mercado e Análise funcionam; Liga e Planejamento aparecem nas abas, mas abrem um cartão *work in progress* por cima de um esqueleto desfocado (sem dados reais).
- **`staging/`** (`…/courtside/staging/`): a versão de teste, com todas as abas funcionando e um selo laranja "teste". Usa `<base href="../">` para pegar ícones, escudos e service worker da raiz.

Quem decide isso é o próprio código: `WEB` (está no site?), `STAGING` (está na pasta `staging/`?) e `FULL` (`!WEB || STAGING`, ou seja, todas as abas). `isSoon()` diz quais abas ganham o selo: tudo que não está na lista `PUB` (hoje `home`, `cast`, `jog` e `ana`). Para liberar uma aba no site, acrescente ela em `PUB`.

## Telas

- **Home**: seu confronto em destaque (placar, categorias com a chance de cada uma, chance de vencer a semana com gráfico, projeção até domingo e jogos restantes), avisos urgentes de escalação e titular fora, e as notícias da liga, escritas a partir dos números do confronto.
- **Ao vivo**: placar ao vivo categoria por categoria, eventos do confronto na coluna da esquerda, figurinhas de todos os jogadores (quem está em quadra mostra o placar do jogo no canto, e o jogo mais perto de acabar fica à esquerda), jogos da NBA do dia e os outros confrontos com números por categoria.
- **Liga**: classificação inteira na ordem da ESPN, com chance de playoff, os confrontos lado a lado, prêmios da semana e o mural de movimentações.
- **Mercado** (tecla M): livres e jogadores dos outros times que melhoram o seu, mostrando as 2 categorias que mais melhoram e as 2 que mais pioram, e um montador de troca com as cartas de quem sai e quem chega.
- **Planejamento**: um cartão por dia com a escalação (foto em cada vaga), seu time por categoria e o ranking da liga por categoria (posição e média por semana de cada time), com colunas que ordenam ao clicar.
- **Análise**: três colunas: sua temporada; **Essa semana** (todos os times em todas as categorias nos números da semana, com a sua posição, a posição média e o "vs todos", colunas que ordenam ao clicar) e o resultado contra cada time; e o relatório do adversário.

**Posição na liga em cada categoria**: sai da média do total da semana de cada time nas semanas já encerradas (o time inteiro, inclusive quem foi pro IR depois; a semana em andamento fica de fora). Em FG% e FT% é a porcentagem de todas as semanas somadas, e em TO menos é melhor. É a mesma conta no ranking, no "seu time por categoria", no relatório do adversário, no "Preciso de" do Mercado, no raio-x dos times e nas notícias. Antes da primeira semana terminar, esses cartões mostram um aviso.

**No celular** (tela até 820px) o layout muda: a logo fica sozinha no topo com os botões à direita; as abas viram ícones (bola, TV, tabela, boneco com +, prancheta, gráfico) e cabem todas na tela; na Home o placar fica no centro com as 3 categorias mais disputadas grandes, as notícias mostram só o título (4 à vista e "ver mais") e os outros confrontos ficam numa linha. As tabelas largas ganham uma versão própria, sem rolagem lateral: seu time por categoria vira uma grade 3×3, o ranking da liga tem botões pra escolher a categoria e "Essa semana" vira uma tabela deitada (categorias nas linhas, times nas colunas). Tablet e computador seguem com as tabelas inteiras.

Clique em qualquer jogador para abrir a ficha (médias, últimos jogos, notícias) e em qualquer time para o raio-x. Atalhos de teclado: aperte `?` no app. Modo claro e escuro no botão de sol/lua (ou tecla `D`). As cores de cada time podem ser trocadas.

## Como as mudanças chegam ao site

1. Tudo é feito na branch **`staging`** deste repositório (ou em branches que entram nela por PR).
2. Assim que algo entra na `staging`, a automação **Publicar no site** ([`.github/workflows/publicar-site.yml`](.github/workflows/publicar-site.yml)) copia o `index.html` para `staging/index.html` do repositório `courtside`. A raiz do site não muda.
3. Quando a versão de teste está aprovada, abre-se um **PR `staging` → `main`** aqui (nunca push direto no `main`). No merge, a mesma automação copia o `index.html` para a raiz do `courtside`.

Ninguém copia nada à mão: `main` aqui é sempre o que está na raiz do site, e `staging` aqui é sempre o que está em `…/courtside/staging/`. A automação grava no `courtside` com uma chave de deploy que só tem acesso a ele (segredo `COURTSIDE_DEPLOY_KEY` deste repositório). Se precisar publicar de novo sem mudar nada, rode a automação na aba Actions (*Run workflow*, que o GitHub só mostra depois que o arquivo chega na `main`). Escudos, ícones, `sw.js` e manifest ficam só no `courtside` e continuam sendo mexidos lá.

### Novidades (release notes)

Toda versão que vai para a `main` leva uma entrada nova na lista `RELEASES` do `index.html` (no topo, com um `id` maior que o anterior: a data, `AAAA-MM-DD`). O texto é curto, para quem só usa o site, e é aprovado antes de subir. Com isso:

- quem abre ou recarrega o site vê uma vez a janela **Novidades** com o que mudou desde a última versão que viu (quem está entrando pela primeira vez não vê);
- quem já está com o site aberto recebe o aviso **"Saiu uma versão nova"** com o botão **Atualizar**: a página confere o `index.html` publicado a cada 5 minutos e quando a aba volta a ficar visível;
- itens com `full:true` falam de abas que o site divulgado ainda não tem e só aparecem no PC e na versão de teste.

A automação **Novidades** ([`.github/workflows/novidades.yml`](.github/workflows/novidades.yml)) roda em todo PR para a `main` e falha se o `index.html` mudou sem uma entrada nova em `RELEASES`.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | O app inteiro (PC e site) |
| `server.ps1` | Servidor local do PC |
| `iniciar.bat` | Liga o servidor e abre o app |
| `extensao/` | Extensão do Chrome que traz os dados da ESPN |
| `config.example.json` | Modelo do `config.json` |
| `fantasycast.ico` | Ícone para o atalho |

Ficam fora do Git (veja `.gitignore`): `config.json`, `historico/`, `logos/`, logs e os rascunhos de design (`mockups.html`, `estilos.html`, `fontes.html`, `figurinhas.html`).

## Privacidade

- No PC, o app roda só em `localhost`. No site, roda inteiro no navegador e conversa direto com a ESPN. Não existe servidor de terceiros guardando nada.
- A extensão usa a sessão do Chrome para falar com a ESPN; ela **não lê nem guarda** os cookies `espn_s2`/`SWID`.
- Nada é alterado na ESPN: os botões "na ESPN" só abrem a página certa para você agir.

## Requisitos

- **PC**: Windows 10/11 (PowerShell 5.1, já incluso), Google Chrome com login na ESPN.
- **Site**: qualquer navegador, e a liga visível ao público.
- Uma liga de ESPN Fantasy Basketball por categorias (ligas por pontos não são suportadas).

---

Projeto pessoal, não afiliado à ESPN ou à NBA.
