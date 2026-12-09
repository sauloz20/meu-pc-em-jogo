# Meu PC em Jogo

[Abra o simulador](https://sauloz20.github.io/meu-pc-em-jogo/).

- **Testar PC:** an�lise por jogo, requisitos m�nimos e recomendados, configura�ao de meta e compara�ao de upgrades.
- **Montar PC:** perfil independente, painel de resultados por jogo, filtros, montagens salvas e link compartilh�vel.
- **Biblioteca:** interface em portugu�s e ingl�s, busca, favoritos e 15 jogos.

Os dez primeiros jogos da lista consultada em 9 de dezembro de 2026 fazem parte do cat�logo. GTA V Enhanced, Rust e os tr�s jogos da primeira versao completam a biblioteca. O ranking exibido � uma captura dessa data. Consulte a [Steam](https://store.steampowered.com/charts/mostplayed) para a ordem ao vivo.

## Rodar localmente

Com Node.js 24 ou superior:

```sh
npm ci
npm test
npm run dev
```

`npm run build` verifica TypeScript e gera o site est�tico em `dist/`. A publica�ao acontece pelo GitHub Pages quando h� altera�oes em `main`.

## Dados e an�lise

O simulador analisa requisitos oficiais de Windows publicados na Steam ou no suporte do est�dio. Usa faixas aproximadas para compara�ao entre modelos de CPU e GPU. Os perfis de Forza Horizon 6 e EA SPORTS FC 26 incluem metas oficiais. Para os demais jogos, o site apresenta a compara�ao com os requisitos publicados, sem estimar FPS. Hardware sem dados suficientes e requisitos indispon�veis recebem estado indeterminado.

A an�lise de armazenamento cobre espa�o publicado e tipo de disco exigido. A versao atual nao verifica conectores, fonte, gabinete, soquete ou pre�o. Os dados de navega�ao salvos ficam no navegador. Os links compartilhados cont�m as pe�as e a meta selecionadas.

As imagens sao servidas pelo CDN da Steam. Marcas e imagens pertencem aos respectivos titulares.
