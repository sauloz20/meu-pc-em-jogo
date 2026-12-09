# Meu PC em Jogo

[Abra o simulador](https://sauloz20.github.io/meu-pc-em-jogo/).

- **Testar PC:** análise por jogo, requisitos mínimos e recomendados, configuração de meta e comparação de upgrades.
- **Montar PC:** perfil independente, painel de resultados por jogo, filtros, montagens salvas e link compartilhável.
- **Biblioteca:** interface em português e inglês, busca, favoritos e 15 jogos.

Os dez primeiros jogos da lista consultada em 9 de dezembro de 2026 fazem parte do catálogo. GTA V Enhanced, Rust e os três jogos da primeira versão completam a biblioteca. O ranking exibido é uma captura dessa data. Consulte a [Steam](https://store.steampowered.com/charts/mostplayed) para a ordem ao vivo.

## Rodar localmente

Com Node.js 24 ou superior:

```sh
npm ci
npm test
npm run dev
```

`npm run build` verifica TypeScript e gera o site estático em `dist/`. A publicação acontece pelo GitHub Pages quando há alterações em `main`.

## Dados e análise

O simulador analisa requisitos oficiais de Windows publicados na Steam ou no suporte do estúdio. Usa faixas aproximadas para comparação entre modelos de CPU e GPU. Os perfis de Forza Horizon 6 e EA SPORTS FC 26 incluem metas oficiais. Para os demais jogos, o site apresenta a comparação com os requisitos publicados, sem estimar FPS. Hardware sem dados suficientes e requisitos indisponíveis recebem estado indeterminado.

A análise de armazenamento cobre espaço publicado e tipo de disco exigido. A versão atual não verifica conectores, fonte, gabinete, soquete ou preço. Os dados de navegação salvos ficam no navegador. Os links compartilhados contêm as peças e a meta selecionadas.

As imagens são servidas pelo CDN da Steam. Marcas e imagens pertencem aos respectivos titulares.
