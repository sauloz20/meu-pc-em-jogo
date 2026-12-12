# Meu PC em Jogo

O recebimento de sugestões e benchmarks pelo site usa Formspree. A publicação
usa o formulário configurado no fluxo do GitHub Pages. Para trocar o formulário,
defina `PUBLIC_FEEDBACK_ENDPOINT` nas variáveis do GitHub Actions e publique
novamente. Fora do GitHub Actions, configure `VITE_PUBLIC_FEEDBACK_ENDPOINT`
antes do build.
O endereço público do formulário dispensa credenciais no navegador. Os
envios chegam à conta configurada no Formspree e incluem o campo `category`.

[Abra o simulador](https://sauloz20.github.io/meu-pc-em-jogo/).

- **Testar PC:** análise por jogo, requisitos mínimos e recomendados, configuração de meta e comparação de upgrades.
- **Montar PC:** perfil independente, painel de resultados por jogo, filtros, montagens salvas e link compartilhável.
- **Biblioteca:** interface em português e inglês, busca, favoritos e 24 jogos.

Os dez primeiros jogos da lista consultada em 9 de dezembro de 2026 fazem parte do catálogo. O ranking exibido é uma captura dessa data. Consulte a [Steam](https://store.steampowered.com/charts/mostplayed) para a ordem ao vivo.

## Comparar peças

A aba compara dois processadores ou duas placas de vídeo. As especificações vêm das bases listadas em **Catálogo de hardware**. Os índices normalizados vêm do CalculateBottleneck v2.4 e são indicativos. Os dados são ligados pela variante do modelo. Campos sem referência ficam em branco na tabela e não geram diferença numérica. Para atualizar as fichas, execute `node generate-comparison.mjs <pasta>` com as mesmas fontes da geração do catálogo.

## Rodar localmente

Com Node.js 24 ou superior:

```sh
npm ci
npm test
npm run dev
```

`npm run build` verifica TypeScript e gera o site estático em `dist/`. A publicação acontece pelo GitHub Pages quando há alterações em `main`.

## Dados e análise

O simulador analisa requisitos oficiais de Windows publicados na Steam ou no suporte do estúdio. A comparação automática confere modelos listados, regras explícitas da fonte, quantidade de RAM e o tipo de disco. Quando a fonte não documenta um modelo ou a combinação exata de resolução, preset e FPS, o resultado fica sem confirmação. Os perfis publicados estão disponíveis em Forza Horizon 6, EA SPORTS FC 26, Cyberpunk 2077, Hogwarts Legacy e HELLDIVERS 2.

O site mostra o espaço publicado e compara o tipo de disco. Espaço livre, rotação, NVMe e DirectStorage exigem conferência conforme a ficha. Os dados de navegação salvos ficam no navegador. Os links compartilhados contêm as peças e a meta selecionadas.

As imagens são servidas pelo CDN da Steam. Marcas e imagens pertencem aos respectivos titulares.

## Montagem, orçamento e benchmarks

É possível reaproveitar uma placa-mãe do catálogo e uma placa de vídeo, conferir pendências na revisão e gerar uma lista de compra imprimível. A comparação aceita duas montagens e usa os totais de compra preenchidos na mesma moeda. O [roteiro de avaliação com iniciantes](usability-montador.md) descreve as tarefas a validar em sessões com participantes.

O montador guia a escolha por categoria. Depois das peças principais, é possível registrar novas informações sobre cooler, fonte, gabinete, ventoinhas e extras, ou avançar para a revisão. Placa-mãe e RAM são filtradas pelo catálogo inicial de plataformas. Limites publicados e listas de CPU devem ser conferidos na ficha do fabricante, incluindo a revisão da placa e a versão da BIOS. As verificações de gabinete e fonte comparam as declarações inseridas pelo usuário. O planejador usa orçamentos preenchidos pelo usuário e não busca preços de lojas.

Na aba **Testes de FPS**, consulte médias publicadas com o PC, o preset e a fonte de cada teste. As medições de referência são documentadas em `public-benchmarks.ts` e aparecem mesmo quando o feed da comunidade está indisponível.

Para enviar um benchmark, faça uma análise no site e abra **Testes de FPS** → **Enviar meu resultado**. O mantenedor recebe o JSON no formulário e pode publicar o resultado após revisão em uma issue com um bloco `json` e a etiqueta `benchmark-reviewed`. Na revisão, confirme a cena, a duração, o ray tracing, o upscaling e a geração de quadros usados. Os resultados da comunidade ficam separados da comparação com requisitos oficiais.

O formulário registra ray tracing, geração de quadros e tecnologia e modo de upscaling em campos próprios. Resultados antigos continuam visíveis com os campos ausentes marcados como não informados. Para priorizar jogos sem medições, agrupe os envios com categoria `benchmark-request` por jogo e meta.

## Catálogo de hardware

O catálogo combina nomes e categorias do [CalculateBottleneck.com Hardware Reference Dataset v2.4](https://calculatebottleneck.com/dataset) e do [GPU Ark](https://huggingface.co/datasets/Intelion/gpuark-gpu-dataset), ambos sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com nomes do [PC Part Dataset de Doc Oliver](https://github.com/docyx/pc-part-dataset) (aviso MIT em `CATALOG-LICENSE-MIT.txt`). Os nomes foram normalizados e deduplicados. As variantes específicas de fabricantes parceiros da GPU não foram incorporadas.

Para atualizar os arquivos gerados, execute `python generate-catalog.py <pasta>`, com `compatibility.json`, `gpuark.csv` e `pcparts-cpu.json` baixados das respectivas fontes. A presença de um modelo no catálogo não significa que ele já tenha dados de desempenho ou lista verificada de placas-mãe. Para processadores sem placa-mãe verificada, o montador pode usar o DDR informado pelo usuário e mantém soquete e BIOS pendentes.
