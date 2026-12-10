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

A análise de armazenamento cobre espaço publicado e tipo de disco exigido. Os dados de navegação salvos ficam no navegador. Os links compartilhados contêm as peças e a meta selecionadas.

As imagens são servidas pelo CDN da Steam. Marcas e imagens pertencem aos respectivos titulares.

## Montagem, orçamento e benchmarks

O montador guia a escolha por categoria. Depois das peças principais, é possível registrar novas informações sobre cooler, fonte, gabinete, ventoinhas e extras, ou avançar para a revisão. Placa-mãe e RAM são filtradas pelo catálogo inicial de plataformas. Limites publicados e listas de CPU devem ser conferidos na ficha do fabricante, incluindo a revisão da placa e a versão da BIOS. As verificações de gabinete e fonte comparam as declarações inseridas pelo usuário. O planejador usa orçamentos preenchidos pelo usuário e não busca preços de lojas.

Para enviar um benchmark, faça uma análise no site e abra **Benchmarks da comunidade**. O formulário monta uma issue pública. Revise o conteúdo no GitHub e envie a issue. A lista do site consulta as issues deste repositório com a etiqueta `benchmark-reviewed`. Aplique a etiqueta depois de conferir os dados, o método e, quando houver, a evidência. Testes comunitários são medições daquele PC e cenário, não previsões para outras máquinas.

## Catálogo de hardware

O catálogo combina nomes e categorias do [CalculateBottleneck.com Hardware Reference Dataset v2.4](https://calculatebottleneck.com/dataset) e do [GPU Ark](https://huggingface.co/datasets/Intelion/gpuark-gpu-dataset), ambos sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com nomes do [PC Part Dataset de Doc Oliver](https://github.com/docyx/pc-part-dataset) (aviso MIT em `CATALOG-LICENSE-MIT.txt`). Os nomes foram normalizados e deduplicados. As variantes específicas de fabricantes parceiros da GPU não foram incorporadas.

Para atualizar os arquivos gerados, execute `python generate-catalog.py <pasta>`, com `compatibility.json`, `gpuark.csv` e `pcparts-cpu.json` baixados das respectivas fontes. A presença de um modelo no catálogo não significa que ele já tenha dados de desempenho ou lista verificada de placas-mãe. Para processadores sem placa-mãe verificada, o montador pode usar o DDR informado pelo usuário e mantém soquete e BIOS pendentes.
