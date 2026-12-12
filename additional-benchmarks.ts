import type { PublicBenchmark } from './public-benchmarks.ts'

function gameplay(game: string, slug: string, cpu: string, gpu: string, ramGB: number,
  resolution: number | undefined, fps: number, low: number, duration: string): PublicBenchmark {
  return {
    game, cpu, gpu, ramGB, ram: ramGB+' GB', os:'', resolution, fps, low,
    source: {
      name:'HowManyFPS', url:'https://howmanyfps.com/benchmarks/'+slug,
      method:['Sessão pública de jogo de '+duration+'; ajustes gráficos e disco não informados.',
        'Public gameplay session of '+duration+'; graphics settings and drive were not reported.'],
    },
  }
}

export const additionalMeasurements: PublicBenchmark[] = [
  gameplay('pubg-battlegrounds','playerunknowns-battlegrounds','AMD Ryzen 5 3600X','Radeon RX 5700 XT',16,1080,96,39,'09:04'),
  gameplay('pubg-battlegrounds','playerunknowns-battlegrounds','AMD Ryzen 5 5500','RTX 3060 Ti',32,1080,121,50,'39:48'),
  gameplay('pubg-battlegrounds','playerunknowns-battlegrounds','Intel Core i5-9400','GTX 1660 Ti',16,1080,125,68,'13:52'),
  gameplay('dota-2','dota-2','AMD Ryzen 5 5600X','Radeon RX 5700 XT',16,1080,122,75,'51:57'),
  gameplay('dota-2','dota-2','AMD Ryzen 7 9800X3D','RTX 3070',32,1080,247,220,'1:32:02'),
  gameplay('apex-legends','apex-legends','AMD Ryzen 5 5600X','Radeon RX 6600',16,1080,164,71,'06:23'),
  gameplay('apex-legends','apex-legends','AMD Ryzen 5 3600X','Radeon RX 5700 XT',16,1440,110,62,'07:35'),
  gameplay('deadlock','deadlock','AMD Ryzen 5 5600X','GTX 1660 Super',16,1080,146,70,'2:14:51'),
  gameplay('deadlock','deadlock','AMD Ryzen 5 5500','RTX 4060',32,1080,97,53,'47:14'),
  gameplay('deadlock','deadlock','AMD Ryzen 7 5700X','Radeon RX 9070 XT',16,1440,157,84,'2:36:47'),
  gameplay('gta-v-enhanced','grand-theft-auto-v-enhanced','AMD Ryzen 5 5600','RTX 4060',32,1080,132,88,'54:03'),
  gameplay('gta-v-enhanced','grand-theft-auto-v-enhanced','Intel Core i7-7700','GTX 1060 6 GB',32,1080,75,39,'44:22'),
  gameplay('gta-v-enhanced','grand-theft-auto-v-enhanced','AMD Ryzen 5 3600X','Radeon RX 5700 XT',16,1440,104,62,'14:27'),
  gameplay('rust','rust','AMD Ryzen 5 3600','Radeon RX 7800 XT',32,1080,66,39,'08:53'),
  gameplay('rust','rust','AMD Ryzen 5 5600','RTX 2060',16,undefined,83,44,'05:14'),
  gameplay('elden-ring','elden-ring','AMD Ryzen 5 3600','RTX 2060 Super',16,1080,57,43,'12:14'),
  gameplay('baldurs-gate-3','baldurs-gate-3','Intel Core i5-4670K','GTX 970',16,1080,63,40,'17:07'),
  gameplay('path-of-exile-2','path-of-exile-2','Intel Core i5-11400F','RTX 5060',32,undefined,135,18,'20:54'),
  gameplay('the-finals','the-finals','AMD Ryzen 7 9800X3D','RTX 5070',32,1080,160,107,'07:49'),
  gameplay('the-finals','the-finals','AMD Ryzen 7 5800X','RTX 3090',32,1440,103,74,'18:10'),
  {
    game:'rob-run', cpu:'AMD Ryzen 5 5600X', gpu:'RTX 5060', ram:'16 GB DDR4-3200', ramGB:16,
    os:'', quality:0, fps:90, approximate:true,
    source:{name:'Comunidade Steam / Steam Community',url:'https://steamcommunity.com/app/4262460/discussions/0/564799430246776774/',
      method:['Média aproximada relatada por um jogador; captura e resolução não documentadas.',
        'Approximate average reported by a player; capture method and resolution were not documented.']},
  },
  {
    game:'slay-the-spire-2', cpu:'APU AMD do Steam Deck', gpu:'AMD RDNA 2 (Steam Deck)', ram:'16 GB LPDDR5', ramGB:16,
    os:'SteamOS', resolution:800, fps:45, statistic:'median', presetLabel:['Padrão','Default'],
    source:{name:'Steam Gamer',url:'https://steamgamer.com/settings/slay-the-spire-2-2868840/',
      method:['Mediana dos relatos com FPS publicado para Steam Deck; configurações das amostras podem variar.',
        'Median of Steam Deck reports with measured FPS; settings can differ between samples.']},
  },
  {
    game:'team-fortress-2', cpu:'Intel Core i5-4670K', gpu:'GTX 960', ram:'', os:'', resolution:1080, fps:231.54,
    customPreset:true, presetLabel:['Comanglia · DX9','Comanglia · DX9'],
    source:{name:'teamfortress.tv',url:'https://www.teamfortress.tv/30680/new-tf2-benchmarks',
      method:['Timedemo de 4.843 quadros em 20,917 segundos, com CPU a 4,9 GHz. Teste antigo da comunidade.',
        'Timedemo with 4,843 frames in 20.917 seconds, CPU at 4.9 GHz. Historical community test.']},
  },
  {
    game:'ea-sports-fc-26', cpu:'AMD Ryzen 7 9800X3D', gpu:'RTX 3060 12 GB', ram:'', os:'', resolution:1080,
    fps:124, quality:3, native:true,
    source:{name:'GameGPU via DontLag',url:'https://dontlag.com/games/ea-sports-fc-26',
      method:['Medição publicada na tabela de testes independentes, com link para o teste original do GameGPU.',
        'Measurement in the independent test table, with a link to the original GameGPU test.']},
  },
  {
    game:'hogwarts-legacy', cpu:'AMD Ryzen 7 7700X', gpu:'GTX 1660 Super', ram:'32 GB DDR5-6000', ramGB:32,
    os:'', resolution:1080, fps:60, approximate:true, quality:1,
    source:{name:'TechSpot',url:'https://www.techspot.com/review/2627-hogwarts-legacy-benchmark/',date:'2023-02-15',
      method:['A análise descreve a média como ligeiramente acima de 60 FPS.', 'The review reports an average just above 60 FPS.']},
  },
  {
    game:'hogwarts-legacy', cpu:'AMD Ryzen 7 7700X', gpu:'Radeon RX 5700 XT', ram:'32 GB DDR5-6000', ramGB:32,
    os:'', resolution:1080, fps:63, quality:3,
    source:{name:'TechSpot',url:'https://www.techspot.com/review/2627-hogwarts-legacy-benchmark/',date:'2023-02-15'},
  },
  {
    game:'marvel-rivals', cpu:'AMD Ryzen 7 9800X3D', gpu:'Radeon RX 6500 XT', gpuModel:'Radeon RX 6500 XT 4 GB',
    ram:'32 GB DDR5', ramGB:32, os:'', resolution:1080, fps:40, approximate:true, quality:0, native:true,
    source:{name:'TechSpot',url:'https://www.techspot.com/article/3157-amd-4gb-gpu/'},
  },
  {
    game:'warframe', cpu:'AMD Ryzen 5 3600', gpu:'Radeon RX 590', ram:'', os:'', resolution:1080, fps:138,
    presetLabel:['Máximo','Max'],
    source:{name:'FrameTimeLab',url:'https://frametimelab.com/games/warframe',
      method:['Registro público atribuído ao conjunto de dados de Kritik Seth.','Public record attributed to the Kritik Seth dataset.']},
  },
]
