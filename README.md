# Courtside

Sua liga de **ESPN Fantasy Basketball** (categorias H2H) ao vivo, num visual muito melhor: placar categoria por categoria, figurinhas dos jogadores, chance de vencer a semana, chance de playoff, escalação ideal, streaming, caçador de trocas, mural de movimentações, notícias e muito mais.

**Abra no navegador do PC ou do celular, cole o link da sua liga e escolha o seu time. Só isso.** Nada pra instalar, nada pra pagar.

## Como usar

1. Abra o Courtside.
2. Cole o link da sua liga da ESPN (o endereço da página da liga, com `leagueId=`).
3. Escolha o seu time.
4. No celular: toque em **Compartilhar → Adicionar à Tela de Início** (iPhone) ou **⋮ → Instalar app** (Android) pra ter o ícone igual a um app. No app, puxe a página pra baixo pra atualizar.

Pra chamar a galera: mande o link com a liga já preenchida, por exemplo `…/courtside/?liga=123456789`. Cada um só escolhe o próprio time.

## Novidades

Quando sai uma versão nova, quem está com o Courtside aberto vê um aviso com o botão **Atualizar**. Depois de atualizar (ou na próxima vez que abrir), aparece uma janela curta contando o que mudou.

## Versão de teste

No endereço principal, a **Home**, o **Ao vivo**, o **Mercado** e a **Análise** estão prontos. As outras abas (Liga e Planejamento) já aparecem, mas com o selo *work in progress* até ficarem prontas. Elas, e as novidades ainda em desenvolvimento, funcionam na versão de teste, em `…/courtside/staging/`.

O código do app é desenvolvido no repositório [`fantasycast-plus`](https://github.com/arielbpaiva-sketch/fantasycast-plus). Aqui ficam só as cópias publicadas: `index.html` na raiz (versão divulgada), `staging/index.html` (versão de teste) e `escudos/` (escudos personalizados dos times).

## Requisito: liga visível ao público

O Courtside lê os dados direto da ESPN, sem login. Por isso a liga precisa estar **visível ao público** (só leitura: ninguém de fora consegue mexer em nada). O comissário ativa uma vez:

**LM Tools → Basic Settings → Edit Settings → Make League Viewable to Public: Yes**

## Privacidade

- Não tem servidor: o app roda inteiro no seu navegador e conversa direto com a ESPN.
- A liga e o time escolhidos ficam salvos só no seu aparelho.
- Nada é alterado na ESPN: os botões "na ESPN" só abrem a página certa pra você agir.

---

Projeto independente, sem relação com a ESPN ou a NBA.
