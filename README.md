# Courtside

Sua liga de **ESPN Fantasy Basketball** (categorias H2H) ao vivo, num visual muito melhor: placar categoria por categoria, figurinhas dos jogadores com quem está em quadra e quem está pegando fogo, chance de vencer a semana, chance de playoff com "E se?", calendário dos playoffs, corrida de MVP e de GM do ano, prêmios da semana, escalação pela chance, streaming até domingo, caçador de trocas com modo punt, aviso da categoria que decide a semana, mural de movimentações com a contagem da waiver, notícias e muito mais.

**Abra no navegador do PC ou do celular, cole o link da sua liga e escolha o seu time. Só isso.** Nada pra instalar, nada pra pagar.

## Como usar

1. Abra o Courtside.
2. Cole o link da sua liga da ESPN (o endereço da página da liga, com `leagueId=`).
3. Escolha o seu time.
4. No celular: toque em **Compartilhar → Adicionar à Tela de Início** (iPhone) ou **⋮ → Instalar app** (Android) pra ter o ícone igual a um app. No app, puxe a página pra baixo pra atualizar.

Pra chamar a galera: mande o link com a liga já preenchida, por exemplo `…/courtside/?liga=123456789`. Cada um só escolhe o próprio time.

## Novidades

Quando sai uma versão nova, quem está com o Courtside aberto vê um aviso com o botão **Atualizar**. Depois de atualizar (ou na próxima vez que abrir), aparece uma janela curta contando o que mudou. Ela abre sozinha nas versões maiores (x.y.0); as correções ficam no botão Novidades do topo.

## Versão de teste

No endereço principal, todas as abas estão prontas: **Home**, **Ao vivo**, **Liga**, **Mercado**, **Planejamento** e **Análise**. As novidades ainda em desenvolvimento aparecem antes na versão de teste, em `…/courtside/staging/`, com o selo "teste" no topo.

## Requisito: liga visível ao público

O Courtside lê os dados direto da ESPN, sem login. Por isso a liga precisa estar **visível ao público** (só leitura: ninguém de fora consegue mexer em nada). O comissário ativa uma vez:

**LM Tools → Basic Settings → Edit Settings → Make League Viewable to Public: Yes**

## O código

O app e o site moram neste repositório. Até 22/12/2026 o código ficava num repositório separado e privado, o `fantasycast-plus`, que foi arquivado: o histórico dele veio inteiro pra cá. Daqui pra baixo, o README é pra quem quer rodar o app no PC ou mexer no código.

O app se chama **Courtside**. Ele é um arquivo só (`index.html`, sem build) que roda de dois jeitos:

| | No seu PC | No site (Courtside) |
|---|---|---|
| Onde | `http://localhost:8787` | GitHub Pages, publicado deste repositório |
| De onde vêm os dados | Extensão do Chrome, com o seu login da ESPN | Direto da API pública da ESPN, sem login |
| Liga | Qualquer liga sua, inclusive privada | Só liga **visível ao público** |
| Abas | Todas | Todas |


## Como funciona no PC

```
Chrome (logado na ESPN)                 Seu PC
┌──────────────────────────┐   dados   ┌────────────────────────────┐    ┌───────────────────────┐
│ Extensão FantasyCast+    │ ────────► │ server.ps1 (localhost:8787)│ ◄──│ index.html no navegador│
│ Bridge (pasta extensao/) │           │ guarda e serve os dados    │    │ (o app)                │
└──────────────────────────┘           └────────────────────────────┘    └───────────────────────┘
```

- **Extensão (`extensao/`)**: busca a liga na ESPN usando a sessão do Chrome (nenhum cookie é lido ou copiado) e manda pro servidor local a cada 30 s com uma aba da ESPN aberta, ou a cada minuto sem ela. Também traz médias, jogadores livres, movimentações da liga e os escudos personalizados dos times, que a ESPN só mostra pra quem está logado. Se a ESPN começar a bloquear os pedidos, ela pausa sozinha e o app avisa.
- **Servidor (`server.ps1`)**: PowerShell puro, sem Node nem Python. Escuta em `http://localhost:8787`, guarda os dados recebidos e serve o app. Guarda os escudos em `logos/` e, em `historico/`, a chance de vencer ao longo da semana (o gráfico da Home, um arquivo por temporada). Só aceita dados da própria página, da extensão ou da aba da ESPN, e só a página do app troca a configuração (com uma chave sorteada a cada vez que o servidor liga); se a ESPN pausar a extensão, serve o último dado guardado.
- **App (`index.html`)**: HTML, CSS e JavaScript num arquivo só. Todo pedido tem prazo: se a ESPN ou a NBA demorar, o app desiste daquele pedido e segue, sem travar.

### Instalação

1. **Baixe** este repositório (botão *Code → Download ZIP*) e extraia, por exemplo, em `Documentos\FantasyCast`.
2. **Configure a liga**: copie `config.example.json` para `config.json` e coloque o ID da sua liga (está na URL do fantasy: `...fantasy.espn.com/basketball/league?leagueId=`**`123456789`**), a temporada e o número do seu time. Isso também pode ser feito depois, em ⚙ Ajustes → Liga. O login da ESPN fica com a extensão: o app não pede `espn_s2` nem `SWID`.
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
- os escudos personalizados vêm da pasta `escudos/` deste repositório, uma cópia do `logos/` do PC. Sem o escudo, aparece a sigla do time;
- funciona no celular e pode ser instalado na tela de início (tem manifest e service worker). No app instalado, que não tem o gesto do navegador, puxar a página pra baixo recarrega com a versão mais nova (o app busca o `index.html` direto da rede antes, porque o site manda a página com cache de 10 min).

### Versão divulgada e versão de teste

O site tem duas cópias do mesmo `index.html`:

- **Raiz** (`…/courtside/`): a versão divulgada, com todas as abas.
- **`staging/`** (`…/courtside/staging/`): a versão de teste, onde as novidades entram antes de ir pra raiz, com um selo laranja "teste" no topo. Usa `<base href="../">` para pegar ícones, escudos e service worker da raiz.

Quem decide isso é o próprio código: `WEB` (está no site?) e `STAGING` (está na pasta `staging/`?). As duas versões têm as mesmas abas; a diferença é só o código de cada branch e o selo. No PC, `?web=1` simula o site divulgado e `?web=1&staging=1`, a versão de teste.

## Telas

- **Home**: seu confronto em destaque (placar, categorias com a chance de cada uma, chance de vencer a semana com gráfico, projeção até domingo e jogos restantes), as notícias da liga com cara de revista (manchete e destaques com ilustração feita no código, escritas a partir dos números da liga: confrontos, movimentações, lesões, destaque e em baixa da semana, **power ranking** com o porquê de cada subida ou queda, **previsão** das próximas semanas e **rivalidade**, com revanche entre times e duelo de jogadores no mesmo jogo da NBA; a manchete e os destaques não repetem assunto, têm no máximo uma lesão e nunca abrem com ela), seus jogadores e as 6 últimas movimentações (a mesma lista da aba Liga, com "ver todas"; no celular, desligadas por padrão e ligáveis em Ajustes). No canto de baixo à direita aparece uma **dica** a cada 45 minutos: ora como usar o app (trocar as cores dos times, simular uma contratação, comparar jogadores), ora um número do seu time ("Seu time é o 2º da liga em REB"), sempre com um botão que leva até o lugar. A primeira sai com 1 minuto de app aberto, cada uma some em 20 segundos (com o mouse em cima, espera) e dá pra desligar em Ajustes. A dica de algo que você já usa não aparece. O único aviso automático do canto é o vermelho, que pede ação no dia: **titular fora** e **escalação** que rende mais jogos, com o botão da ESPN. Ele passa na frente das dicas, aparece uma vez por situação (volta ao recarregar a página) e mais uma na meia hora antes do primeiro jogo, e segue ligado mesmo com as dicas desligadas. Fora isso, o canto só mostra a resposta ao que você acabou de fazer, como o Desfazer. O que acontece no jogo e na liga fica nas telas: viradas e lesões do seu confronto nos eventos do Ao vivo, streaming no Planejamento, contratações e jogador bom solto nas movimentações, e quem você acompanha no bloco De olho. As notícias da Home não repetem o seu confronto nem a melhor contratação, que já estão no placar e no Mercado. A partir da segunda semana, entra nas notícias o **recap da semana**: uma matéria curta sobre o seu confronto que acabou, com o placar, as categorias decididas por pouco (com a diferença de cada uma), as levadas e as perdidas com folga, o titular que mais passou da própria média e o que mais ficou abaixo dela, o que ficou no banco e quantos jogos os titulares de cada lado fizeram. Ela é a manchete na segunda e na terça e depois segue na lista até o confronto acabar; no pé da matéria dá pra ir ao recap das semanas anteriores, e a busca tem a ação Recap da semana. O placar e as categorias saem dos totais da ESPN. O resto usa o histórico dia a dia (o mesmo da Corrida MVP) e só aparece quando a soma dos titulares, dia por dia, bate com esses totais. A conta do banco só considera o reserva que cabia na escalação do dia sem tirar um titular que jogou, e só diz que uma categoria virava quando o total refeito passa o do adversário. No celular, do primeiro ao último jogo do seu time na noite, Seus jogadores vem antes das notícias, a não ser que outra ordem tenha sido escolhida em Ajustes. Os blocos e a ordem podem ser escolhidos em Ajustes, e o placar pode ser compartilhado como imagem. Embaixo da chance fica a **próxima jogada**, tirada do mesmo plano de streaming do Planejamento: uma faixa no tom do seu time com quem entra e quem sai hoje (ou no primeiro dia com troca), quantas contratações o plano tem além dessa e quanto a chance sobe com ele inteiro. No computador ela tem o botão Ver plano; no celular e no tablet, a faixa toda é o botão. Sem plano, ela some.
- **Ao vivo**: placar ao vivo categoria por categoria, eventos do confronto na coluna da esquerda (cada confronto guarda os seus ao trocar, e o seu segue sendo acompanhado com outro aberto; no seu confronto, em cima dos eventos fica a **linha do tempo da chance**: o gráfico da chance de vencer ao longo da semana e, em cada evento, quantos pontos só ele mexeu na chance (a conta desfaz o evento e compara; menos de 1 ponto não aparece). A linha começa sempre na segunda: os dias em que o Courtside não estava aberto são refeitos pelo placar do fim de cada dia e aparecem tracejados. Um clique no gráfico abre a semana em tamanho grande, com um botão por dia, e a lista do que aconteceu, cada ponto com o nome do evento que mais puxou a chance naquela direção (ou "Ritmo dos jogos", quando os lances não explicam a mudança): em cada evento, as categorias que mexeram na chance, o placar antes e depois e quem fez o quê, inclusive o que mudou enquanto o Courtside esteve fechado), figurinhas de todos os jogadores (quem está com jogo rolando mostra o placar do jogo no canto e uma tarja no pé da foto, verde "em quadra" ou neutra "no banco", pela lista `active` do endpoint de jogos do fantasy da ESPN, a mesma do Fantasycast deles; depois de 8 minutos jogados, a tarja vira fogo 🔥 ou gelo 🧊 com a porcentagem quando ele rende acima ou abaixo da média dele nos mesmos minutos, e cada número ganha ▲ ou ▼ quando está acima ou abaixo do ritmo dele; os números ficam todos na mesma cor; FG e FT trazem a porcentagem no canto e os acertos/tentativas dentro da barra, e o jogo mais perto de acabar fica à esquerda), jogos da NBA do dia e os outros confrontos com números por categoria e a chance de cada um. O botão **Figurinhas / Mesa** troca as figurinhas por uma mesa: os dois elencos em linhas compactas (lado a lado na tela larga), com os mesmos números, setinhas e fogo ou gelo, anel verde na foto de quem está em quadra e o total do dia dos titulares. A escolha fica salva; no celular, a primeira vez abre em Mesa. No celular a Mesa mostra um cartão por jogador: nome, vaga e status em cima, e os 9 números em caixinhas com a sigla em cima de cada um (vazadas quando é a média, antes do jogo); quem não joga no dia fica só com o nome e o status, e o nome do time fica preso no topo ao rolar. Quando o **adversário da semana contrata** alguém, entra um evento no confronto com quem chegou, quem saiu e quanto isso mexeu na sua chance (a chance de agora contra a chance com o elenco dele desfeito). No PC, sai também um aviso do Windows, se estiver ligado em Ajustes. A Home soma as contratações dele na semana. Quando um jogador faz algo que mexe em **categoria apertada** (a mesma marca do placar), o lance toma a tela do Ao vivo por uns 4 segundos: a bola de 3 cai na rede, o chute errado bate no aro e sai, e cada tipo de lance (cesta de 2, lance livre, rebote, assistência, roubo, toco, turnover) tem a sua animação, com o nome de quem fez, quanto a categoria mudou e quanto a chance da semana andou. A ESPN manda só os totais de cada jogador, então o lance sai da diferença entre duas atualizações, e o quanto ele mexeu na chance sai de refazer a conta sem ele. Por atualização passam os que mais mexeram na chance: até 3 no site e até 2 no PC, onde os dados chegam a cada 30 a 60 s. Um toque pula pro próximo, Esc fecha, e **Lances em tela cheia**, em Ajustes, desliga. Embaixo das categorias, o botão **Semana / Hoje** troca o acumulado da semana pela soma dos titulares só no dia aberto (num dia passado, o botão leva o nome do dia), e o placar grande e o pequeno passam a contar só as categorias daquele dia. No celular e no tablet, um placar pequeno aparece ao rolar, e os eventos ficam numa linha, com o último e "ver todos". No computador, os jogos do dia, a semana, os dias e o seletor Figurinhas / Mesa ficam num cartão no pé da coluna da esquerda, embaixo dos eventos, e a seção Outros confrontos recolhe pelo título; com a coluna inteira recolhida, eles voltam pra uma linha em cima dos jogadores. A Mesa ocupa a altura toda do painel, com foto, nome e números crescendo junto. No computador, com o Ao vivo aberto e à vista, a tela não apaga sozinha (Screen Wake Lock API); em outra aba ou com a janela minimizada, o computador volta a dormir no tempo normal. O Safari só libera a tela acesa depois de um clique ou tecla na página: quem abre direto no Ao vivo precisa clicar uma vez.
- **Liga**: três colunas no computador: classificação inteira na ordem da ESPN (com o botão **Prêmios da semana**, que abre uma janela com o MVP da semana e os outros prêmios em cartões) sobre a chance de playoff; **Corrida MVP** (top 10, com foto e as 3 melhores médias) sobre o **GM do ano**; e o mural de movimentações (jogador bom solto que ainda está na waiver ganha o selo "waiver 10 h", com quanto falta pra ela rodar; a waiver processa toda madrugada, por volta das 5h de Brasília). As corridas usam o histórico dia a dia da temporada, que vem pronto do site (veja **Histórico** abaixo) e fica guardado no aparelho; sem o arquivo pronto, ele é baixado da ESPN na primeira vez, com uma barra de progresso (a conta fica em `calcCorridaMVP` e `calcCorridaGM`). A classificação mostra só o nome dos times, sem selo. O GM do ano mostra a nota final de cada time, sem decimais.
- **Mercado** (tecla M): livres e jogadores dos outros times que melhoram o seu, em duas visões: **Contra a liga** (a temporada toda, com as 2 categorias que mais melhoram e as 2 que mais pioram) e **Nesta semana** (quanto cada livre muda a chance de vencer o confronto, pela simulação). Os livres vêm agrupados por quem sai, e a melhor troca ganha a etiqueta "vale gastar" quando compensa. Quem ganhou ou perdeu 4 minutos por jogo ou mais nos últimos 15 dias traz um selo ao lado do nome, "+5 min" ou "−4 min", junto do selo de quente e frio; o (i) do título explica os dois. Em **Abro mão** (modo punt), as categorias marcadas ficam com peso zero no valor dos jogadores e na lista Contra a liga, e o título mostra o selo "punt". Um selo no título avisa quando sobra contratação hoje. Jogador que você soltou ganha o selo "você soltou" com a data, e o livre que sobe a temporada mas tira chance nesta semana avisa "troque na segunda". A lista mostra até 10 livres, em duas páginas de 5, e as 5 melhores trocas. As trocas podem ser de 1 por 1, 2 por 2, 2 por 1 ou 1 por 2, e só entram as boas pros dois lados (o outro time ganha pelo menos metade do que você ganha); quando um lado recebe mais jogadores do que dá, a conta já considera que ele solta quem menos faz falta pra chance dele. Na troca que abre vaga no seu elenco, uma linha diz com o que os quadradinhos comparam: o seu time já com o melhor livre no lugar do pior. **Preciso de** marca as duas piores categorias em vermelho e mostra a posição do seu time na liga em cada uma. O ganho aparece em pontos de chance ("+4.8 pts"), e no celular os filtros ficam atrás do botão **Filtros**, com o resumo do que está ligado. Ao lado, um montador de troca com as cartas de quem sai e quem chega (e as médias somadas, quando um lado tem mais de um jogador). Em telas largas, a lista vira duas colunas e as cartas da troca crescem.
- **Planejamento**: um cartão por dia com a escalação (foto em cada vaga e, ao lado do nome, as 3 categorias em que o jogador mais se destaca, pela média dos últimos 15 dias). Embaixo de cada dia ficam o banco (quem tem jogo dá pra arrastar pra uma vaga; antes de soltar, a vaga mostra como fica a chance da semana) e a produção esperada do dia contra a do adversário. **Simular troca** testa um livre ou uma troca a partir de um dia, e o ↗ de cada dia abre aquele dia na ESPN. Em cima dos cartões, duas faixas: **Streaming** (de hoje até domingo, os livres que mais sobem a chance em cada dia, dentro do limite de contratações da semana e do dia em que a waiver processa) e **Pela chance** (trocas entre banco e titular que sobem a chance da semana; quando o plano já tem a melhor escalação mas a ESPN ainda não, avisa que falta mudar hoje na ESPN). O streaming da Home e o do Planejamento saem da mesma conta. Ela monta dois planos, um só com os 6 livres de maior valor geral e outro com até 100 (uma triagem sem sorteio ordena as trocas e as 12 melhores são simuladas), e fica com o que termina com a maior chance. Até 0,3 ponto de diferença, vale o de menos contratações. Os dias que já foram mostram como foi o dia: o placar de categorias contra o adversário, com as que você venceu e perdeu. O plano fica salvo no navegador até o fim da semana; nada muda na ESPN. Os botões Esta semana, Próxima e **Playoffs** trocam a visão: **Playoffs** abre com a leitura em frase: a sua chance de playoff e de título (as mesmas da Liga), a fase mais difícil e a mudança que mais ajuda. Depois vem um cartão por fase do mata-mata, com os 3 adversários mais prováveis, a frequência com que você cruza com cada um, os jogos do elenco dele contra os do seu, a sua chance de passar e as categorias que você leva ou perde em 60% das vezes ou mais. Esses números saem da mesma simulação da coluna Campeão, que agora guarda contra quem você cai em cada fase. **O que fazer** lista até 4 trocas de 1 por 1 (jogador de outro time com valor parecido na temporada e mais jogos nas rodadas) e até 4 livres, com o ganho em pontos na chance de passar de cada fase: o elenco é trocado, a força da rodada é refeita e a chance é medida contra os adversários prováveis, pelo peso de cada um. Vale o elenco de hoje, sem quem está na vaga de IR. A tabela de jogos de cada jogador por rodada (do seu time ou os 30 melhores dos outros) e dos times da NBA fica embaixo, de apoio, fechada no celular.
- **Análise**: no computador, tudo numa tela só, em três colunas de cartões com seletor no título: **Sua temporada / Adversário** (o relatório do adversário); **Esta semana / Seu time por categoria** (Esta semana tem quatro visões, e a escolha fica salva: **Forças**, as categorias em que você manda, está na briga ou ficando pra trás, com quanto falta pra subir e um atalho pro Mercado; **Régua**, cada categoria do pior ao melhor da liga, com você e o adversário; **Teia**, a sua posição em cada categoria contra a do adversário; e **Tabela**, todos os times em todas as categorias. Todas mostram o placar "vs todos" da semana. Seu time por categoria mostra o seu time em barras de força contra os outros); **Contra cada time / Sorte e tabela**; e o **ranking da liga** por categoria. **Sorte e tabela** mostra todos os times da liga, do mais sortudo ao mais azarado. Em cada semana encerrada, os totais de cada time enfrentam os de todos os outros pela regra da liga (a campanha "vs todos"); a fração de vitórias de cada semana, somada, dá as vitórias esperadas, e a sorte é a campanha de verdade menos esse esperado. O (i) ao lado do seletor faz a conta do seu time por extenso e diz com quantas semanas ela foi feita; com menos de 5 semanas, um aviso em cima da lista diz que o número ainda oscila. A coluna **Tabela que falta** ordena os times pela dificuldade dos adversários que cada um ainda enfrenta na temporada regular ("a mais difícil", "2ª mais fácil"), medida pela campanha "vs todos" desses adversários, sem contar os confrontos deles contra o próprio time. Em Sua temporada, **O que falta** deixa marcar cada semana que falta como vitória (1 toque) ou derrota (2 toques) e mostra como fica a chance de playoff ("E se?"); a conta normal não muda.

**Posição na liga em cada categoria**: sai da média do total da semana de cada time nas semanas já encerradas (o time inteiro, inclusive quem foi pro IR depois; a semana em andamento fica de fora). Em FG% e FT% é a porcentagem de todas as semanas somadas, e em TO menos é melhor. É a mesma conta no ranking, no "seu time por categoria", no relatório do adversário, no "Preciso de" do Mercado, no raio-x dos times e nas notícias. Antes da primeira semana terminar, esses cartões mostram um aviso.

**Chances**: a chance de vencer a semana sai de 2000 semanas simuladas (sempre o mesmo sorteio, então o número não pula à toa). Cada jogador entra com a média da temporada, com peso maior no que é recente: cada jogo dos últimos 30 dias conta 2 vezes e cada jogo dos últimos 15 conta 4. Sem jogo nos últimos 30 dias (lesão, por exemplo), vale a da temporada, desde que ele tenha jogado pelo menos 10% dos jogos que o time dele já fez (5 de 60 não serve); abaixo disso, ou sem jogo na temporada, a projeção da ESPN pra temporada. É a mesma média do Planejamento; por isso Home, Ao vivo, Análise, Mercado, Planejamento e notícias mostram o mesmo número (só o Planejamento muda se você simular uma troca). Pra achar a melhor contratação, o app testa dezenas de trocas com 800 semanas simuladas cada e refaz com as 2000 as que vão pra tela. A escalação automática dos dias que faltam também escolhe por essa média. Cada jogador entra em quadra com uma chance que depende do status (ativo, em dúvida, questionável, duvidoso), e uma semana boa ou ruim puxa todas as categorias juntas. Antes de a semana ter jogos, a chance fica mais perto de 50% (metade da distância) e vai soltando ao longo do primeiro dia, porque nesse ponto o favorito da simulação acerta pouco. A conta também leva o costume de cada time: quem contrata muito passa de 100% dos jogos possíveis com o elenco de segunda, e quem deixa vaga vazia fica em 75%. Esse uso de jogos vem das semanas já encerradas (o mesmo histórico da Corrida MVP) e vale só pros dias depois de hoje: o adversário que joga mais ganha jogos de um jogador de reposição, e o time que joga menos tem cada jogo menos provável. No seu time só vale o "menos", porque o que você contratar entra pelo Planejamento. Na primeira visita, até o histórico da temporada chegar (no máximo 8 segundos), a chance da semana aparece como "calculando", pra não mostrar um número que vai mudar. A chance de playoff simula 3000 vezes as semanas que faltam e desempata como a liga: confronto direto e, depois, total de categorias. A vantagem de um time sobre o outro em cada categoria mistura duas medidas. Um quarto vem da força do elenco de hoje, com a mesma média (e as mesmas regras de reserva) nos jogos de verdade de cada time da NBA naquela semana. Os outros três quartos vêm do desempenho real: a média dos totais que cada time fez nas semanas já encerradas, que carrega o que o elenco de hoje não mostra, como o costume de contratar e de escalar. Na primeira semana, sem nada jogado, vale só o elenco. A chance de título (coluna Campeão na Liga e na ficha do time) continua a mesma simulação pelo mata-mata: os classificados entram na chave pela posição (1º contra o último classificado), cada fase usa a força dos times nos dias da rodada, que nos playoffs junta 2 semanas, e empate passa o de melhor campanha. O valor de cada jogador nas 9 categorias (escalação automática, força da semana, quente/frio, Mercado) é a mesma conta em todo o app.

**Testes automáticos**: a automação **Testes** ([`.github/workflows/testes.yml`](.github/workflows/testes.yml)) roda a cada envio pra `staging` ou `main` e em todo PR, e o GitHub manda e-mail quando algo quebra. São quatro partes, em [`.github/testes/`](.github/testes/):

- `contas.mjs`: roda o `index.html` inteiro sem navegador, com dados gravados em 24/12/2026 (times anônimos), e confere as chances, as trocas, o GM e o MVP, mais os casos que já deram problema (All-Star, jogo adiado, placar fora do ar, prazo de trocas, segunda-feira). Leva uns 10 segundos.
- `telas.mjs`: abre as seis abas num Chrome de verdade, em tamanho de celular e de computador.
- `servidor.mjs`: liga o `server.ps1` no Windows e testa quem pode trocar a configuração.
- `diario.mjs`: todo dia às 08:00, com a ESPN de verdade. Confere o formato da resposta, o histórico contra o placar oficial e os números dos jogadores contra a súmula da NBA.

```bash
node --test .github/testes/contas.mjs
node .github/testes/telas.mjs
```

Mudou uma conta de propósito? Os números novos vão pra `esperado.json`, e o `git diff` dele mostra o que mudou e quanto:

```bash
GRAVAR=1 node --test .github/testes/contas.mjs
```

**Backtest**: [`.github/scripts/backtest.mjs`](.github/scripts/backtest.mjs) confere se a chance da semana bate com o que acontece. Ele refaz cada manhã das semanas já encerradas com o histórico do site (elenco, placar parcial e médias só até a véspera), roda a simulação que está no `index.html` e compara com o resultado. Os números da simulação (peso das médias, variação de jogo pra jogo, fator do time e freio do começo da semana) saíram dele, em 21/12/2026, com as semanas 2 a 9 da liga padrão: o erro da chance da semana (Brier) caiu de 0.196 pra 0.178, contra 0.25 de quem chuta 50% sempre, e o total real passou a cair na faixa prevista na proporção certa. O uso de jogos de cada time entrou depois, pelo mesmo backtest. Antes de mexer nessas contas, rode o backtest antes e depois:

```
node .github/scripts/backtest.mjs index.html historico/corr-523629367-2027.json 523629367 2027
```

A chance de playoff e de título tem um backtest irmão, [`.github/scripts/backtest-playoff.mjs`](.github/scripts/backtest-playoff.mjs), que mede a previsão dos confrontos futuros: pra cada semana encerrada N e cada confronto de uma semana posterior, ele refaz a chance com o que se sabia no fim de N e compara com o resultado, por distância (1, 2, 3 ou mais semanas à frente) e contra duas linhas de base, sempre 50% e a campanha "vs todos". Em 22/12/2026, com as semanas 1 a 9 (144 previsões de 32 confrontos), a conta só com a força do elenco errava mais que chutar 50% (Brier 0.272 contra 0.25): era confiante demais, e quando dizia 74% o favorito levava 56%. Com o desempenho real pesando 0.75 o Brier caiu pra 0.222, e o erro por categoria foi de 0.234 pra 0.211. Mexer no encolhimento (0.7) ou no rumo (0.3) depois disso não melhorou, então os dois ficaram. A campanha "vs todos" sozinha empata com o app no vencedor do confronto (0.224) e perde longe por categoria.

```
node .github/scripts/backtest-playoff.mjs index.html historico/corr-523629367-2027.json 523629367 2027
```

Os dois backtests deixam de fora a semana com dia faltando no histórico ou com placar que não bate com o da ESPN, e avisam no começo e no fim da saída. O histórico só é atualizado na `main`: em outra branch, use o de lá (`git show origin/main:historico/corr-523629367-2027.json > /tmp/corr.json`). Em 29/12/2026, com as semanas 2 a 10, a chance por categoria estava calibrada e a da semana, confiante demais (dizia 96% e acontecia 89%). O `backtest.mjs` ganhou variantes pra medir isso. Ligar o ruído das categorias com peso 0.5 baixou o erro da semana de 0.1856 pra 0.1821 sem mexer no da categoria. O app ainda não usa essa variante.

É uma liga e são poucas semanas: serve pra pegar erro grande. No backtest de playoff cada confronto aparece várias vezes, visto de semanas diferentes, e os playoffs (rodadas de 2 semanas) ainda não têm resultado pra medir. O histórico não guarda a etiqueta de lesão da ESPN, então o backtest usa um substituto (quem faltou aos 2 últimos jogos do time conta como fora).

**Números**: stats (médias e totais por categoria, de jogador e de time) e porcentagens usam ponto (18.5 PTS, FG% 48.2, "+2.8%"). Vírgula só no que não é stat, como a posição média (2,9º) e as vitórias projetadas.

**No celular** (tela até 820px) o layout muda: o topo fica só com a logo e 4 botões (busca, eventos, Novidades e Ajustes; pra atualizar, puxe a página no app instalado); as abas vão pro rodapé, com ícone e nome; o placar da Home usa a mesma grade de categorias do Ao vivo; a linha embaixo da chance fica parada, em até três linhas; a classificação vira uma lista, com tracejado no corte dos playoffs; e as movimentações da Home usam a lista compacta da Liga. Ao lado da semana aparece há quanto tempo os dados chegaram (passou de 90 s, vira alerta). Trocar de aba volta pro topo, deslizar pro lado troca o dia (Home e Ao vivo) e o botão voltar fecha a ficha ou a busca antes de sair. As tabelas largas ganham uma versão própria, sem rolagem lateral: o ranking da liga tem um menu no título pra escolher a categoria e "Esta semana" vira uma tabela deitada (categorias nas linhas, times nas colunas). No Planejamento, uma fileira de dias em cima dos cartões leva até cada dia (e marca o que está à vista), as vagas vazias mostram a sigla numa etiqueta tracejada; na Análise, "Seu time por categoria" vira uma lista, com a barra de força na largura toda e botões pra ordenar por categoria, força ou chance. "Sorte e tabela" põe o nome e a sorte em cima e o resto (campanha, esperado, vs todos e tabela que falta) por extenso embaixo. As janelas têm fundo quase sólido, os nomes longos de time e jogador quebram de linha em vez de cortar e o topo grudado vai de ponta a ponta. Tablet e computador seguem com as tabelas inteiras. No computador (1200px ou mais), o menu fica numa barra à esquerda: o logo, as seis abas com ícone e, embaixo, há quanto tempo os dados chegaram e os botões de busca, eventos, Novidades, Ajustes e atualizar. O botão do alto abre a barra com os nomes inteiros ou recolhe pra só ícone e nome curto, e a escolha fica salva; o conteúdo ocupa a altura toda da janela. Em telas de 2200px ou mais, como as ultrawide, a letra fica um ou dois tamanhos maior.

Clique em qualquer jogador para abrir a ficha e em qualquer time para a ficha do time. As duas têm uma faixa na cor de quem tem o jogador (seu time, outro time ou verde pra livre) e foto ou escudo com anel. A do jogador mostra as médias em quadradinhos (temporada, 15 dias, 7 dias ou 5 jogos), últimos jogos e notícias traduzidas pro português e resumidas. Quando os minutos mudaram, uma linha acima dos quadradinhos avisa: "33 min por jogo nos últimos 15 dias, 7 a mais que na temporada". Ela só aparece com diferença de 4 minutos ou mais, 5 jogos nos últimos 15 dias e 5 antes deles, pra não marcar quem acabou de voltar de lesão nem um jogo com prorrogação. Minuto costuma mudar antes da média: no histórico da liga, 71% dos que ganharam 4 minutos produziram acima da temporada nas duas semanas seguintes, e nenhum dos que perderam 4. O aviso só descreve, a previsão continua usando a mesma média. Já a ficha do time mostra campanha, posição, chance de playoff e chance de 1º em quadradinhos, as categorias fortes e fracas e o elenco com foto. No computador, a ficha do jogador tem duas colunas (médias à esquerda, últimos jogos em tabela e notícias à direita) e a do time mostra o elenco com as 9 categorias, separando titulares, banco e IR, com os próximos confrontos e as movimentações ao lado; no celular, as janelas sobem de baixo e o elenco vira uma lista de duas linhas por jogador. Na comparação, o celular mostra um período por vez. O (i) ao lado dos títulos abre a explicação no clique ou no toque e fica aberto até fechar. A ★ da ficha põe o jogador em **De olho** (bloco na Home e avisos quando ele volta de lesão, se machuca ou entra em alta).

A lupa no topo (ou `/`) acha jogadores, times, abas, semanas e ações. No computador, o topo tem busca, eventos, Novidades, **Ajustes** e atualizar. A engrenagem abre **Ajustes**: a liga (nome, ID, temporada e o botão pra trocar), tema claro, escuro ou automático (segue o aparelho), cores dos times, letra maior, cores pra daltônico (violeta e dourado, que quem tem daltonismo vermelho-verde enxerga), reduzir animações, aba inicial, lances em tela cheia, dicas de uso, vibração, avisos (os do Windows só no PC) e blocos da Home; lá também dá pra rever o tour de boas-vindas. Atalhos de teclado: aperte `?` no app.

## Como as mudanças chegam ao site

1. Tudo é feito na branch **`staging`** (ou em branches que entram nela por PR).
2. Assim que algo entra na `staging`, a automação **Publicar no site** ([`.github/workflows/publicar-site.yml`](.github/workflows/publicar-site.yml)) monta o site de novo e o `index.html` da `staging` vai para `…/courtside/staging/`. A raiz do site não muda.
3. Quando a versão de teste está aprovada, abre-se um **PR `staging` → `main`** (nunca push direto no `main`). No merge, a mesma automação publica o `index.html` da `main` na raiz.

Ninguém copia nada à mão. O site é montado pelo script [`.github/scripts/montar-site.sh`](.github/scripts/montar-site.sh) e publicado pelo GitHub Pages no modo GitHub Actions: a raiz sai da `main` (`index.html`, `sw.js`, manifest, `escudos/`, `icons/`, `historico/` e `novidades/`) e a pasta `staging/` leva só o `index.html` da branch `staging`. O resto do repositório (servidor do PC, extensão, scripts, vídeo) não vai pro site. Escudos, ícones, `sw.js` e manifest valem sempre os da `main`. Se precisar publicar de novo sem mudar nada, rode a automação na aba Actions (*Run workflow*).

### Histórico

A automação **Histórico** ([`.github/workflows/historico.yml`](.github/workflows/historico.yml)) roda todo dia (e pode ser disparada à mão) a partir da `main`, marcada pras 07:00 de Brasília. O GitHub pode atrasar: em 23 e 24/12/2026 ela rodou às 14h. O script [`.github/scripts/historico-corr.mjs`](.github/scripts/historico-corr.mjs) baixa da ESPN só os dias novos da temporada e grava `historico/corr-<liga>-<temporada>.json` na `main`; quando o arquivo muda, a mesma automação publica o site de novo. O app, no site e no PC, pega esse arquivo antes de baixar qualquer coisa da ESPN, então a Corrida MVP e os dias passados do Planejamento abrem na hora.

### Novidades (release notes)

Toda versão que vai para a `main` leva uma entrada nova na lista `RELEASES` do `index.html` (no topo, com um `id` maior que o anterior: a data, `AAAA-MM-DD`). O texto é curto, para quem só usa o site, e é aprovado antes de subir. Com isso:

- quem abre ou recarrega o site vê uma vez a janela **Novidades** com o que mudou desde a última versão que viu (quem está entrando pela primeira vez não vê); A janela só abre sozinha quando, entre as versões não vistas, existe uma x.y.0. Correção (x.y.z) fica no botão Novidades do topo e entra na janela da próxima x.y.0;
- quem já está com o site aberto recebe o aviso **"Saiu uma versão nova"** com o botão **Atualizar**: a página confere o `index.html` publicado a cada 5 minutos e quando a aba volta a ficar visível.

A automação **Novidades** ([`.github/workflows/novidades.yml`](.github/workflows/novidades.yml)) roda em todo PR para a `main` e falha se o `index.html` mudou sem uma entrada nova em `RELEASES`.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | O app inteiro (PC e site) |
| `sw.js`, `manifest.webmanifest`, `icons/` | O que deixa o site instalável como app |
| `escudos/` | Escudos personalizados dos times, usados no site |
| `historico/` | Histórico dia a dia da temporada (`corr-*.json`), gravado pela automação |
| `novidades/` | Vídeo e imagem da janela de Novidades |
| `video-novidades/` | Projeto que gera o vídeo das novidades |
| `server.ps1` | Servidor local do PC |
| `iniciar.bat` | Liga o servidor e abre o app |
| `extensao/` | Extensão do Chrome que traz os dados da ESPN |
| `config.example.json` | Modelo do `config.json` |
| `.github/` | Automações: publicar no site, novidades, histórico e testes. Em `scripts/`, o backtest das chances; em `testes/`, os testes automáticos |
| `fantasycast.ico` | Ícone para o atalho |

Ficam fora do Git (veja `.gitignore`): `config.json`, o histórico da chance gravado no PC (`historico/wph-*.json`), `logos/`, logs e os rascunhos de design (`mockups.html`, `estilos.html`, `fontes.html`, `figurinhas.html`).

## Privacidade

- No PC, o app roda só em `localhost`. No site, roda inteiro no navegador e conversa direto com a ESPN. Não existe servidor de terceiros guardando nada.
- A primeira exceção é a tradução: o começo do texto das notícias da ficha do jogador é mandado pro tradutor do Google (só o texto da notícia, nada da sua liga). A manchete quase sempre o app monta em português sozinho. A tradução fica guardada no aparelho; se o Google recusar, aparece só a manchete, e em inglês fica a rara manchete que o app não sabe montar.
- A segunda é o contador de uso, só no site (a conta fica em `CONTA.cod`, no `index.html`; vazio, não conta nada). Ele avisa o [GoatCounter](https://www.goatcounter.com) que alguém abriu o app e quais abas usou. Liga, time e endereço da página não vão. O GoatCounter não usa cookie nem guarda o IP; fica com os totais por dia, navegador, sistema, idioma e país. Dá pra desligar em Ajustes, em **Contar o uso do app**. A versão de teste conta separado, com `/teste` na frente.
- A extensão usa a sessão do Chrome para falar com a ESPN; ela **não lê nem guarda** os cookies `espn_s2`/`SWID`.
- Nada é alterado na ESPN: os botões "na ESPN" só abrem a página certa para você agir.

## Requisitos

- **PC**: Windows 10/11 (PowerShell 5.1, já incluso), Google Chrome com login na ESPN.
- **Site**: qualquer navegador, e a liga visível ao público.
- Uma liga de ESPN Fantasy Basketball por categorias (ligas por pontos não são suportadas). A chance de playoff conta uma vitória por semana; em liga Each Category, em que cada categoria vale uma vitória, ela sai errada.

---

Projeto pessoal, não afiliado à ESPN ou à NBA.
