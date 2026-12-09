# Meu PC em Jogo

Simulador bilíngue de desempenho para testar o PC atual, planejar uma montagem e comparar upgrades. Os perfis ficam no navegador. A versão inicial cobre Forza Horizon 6, Red Dead Redemption 2 e EA SPORTS FC 26.

## Rodar localmente

```sh
npm ci
npm run dev
```

`npm run build` verifica TypeScript e gera o site estático em `dist/`. `npm run preview` serve o build localmente. Para hospedar, publique o conteúdo de `dist/` em um serviço estático.

## Dados e análise

A análise usa requisitos oficiais e faixas aproximadas de hardware. As faixas são uma classificação inicial para comparação e não medem FPS. Para metas cobertas por um perfil oficial mais exigente, o resultado mostra qual referência foi usada. Quando os dados são insuficientes, a interface informa isso. O catálogo distingue modelos de notebook quando cadastrados. Ele ainda tem cobertura limitada e não verifica dimensões, conectores, consumo, soquetes ou preços.

- [Forza Horizon 6 — Forza Support](https://support.forza.net/hc/en-us/articles/50088215399827-Forza-Horizon-6-PC-Specs)
- [Red Dead Redemption 2 — Steam](https://store.steampowered.com/app/1174180/)
- [EA SPORTS FC 26 — Steam](https://store.steampowered.com/app/3405690/)

As imagens de capa são servidas pelo CDN da Steam. Marcas e imagens pertencem aos respectivos titulares.

