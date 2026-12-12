import type { PC, Target } from './data'
import { rankBenchmarkRigs, type BenchmarkRig } from './benchmark-match.ts'
import { additionalMeasurements } from './additional-benchmarks.ts'

const techSpot = {
  name: 'TechSpot',
  url: 'https://www.techspot.com/article/3128-forza-horizon-6-benchmark/',
  date: '2026-05-16',
  method: ['Benchmark integrado ao jogo', 'Built-in game benchmark'],
} as const

const wccftech = {
  name: 'Wccftech',
  url: 'https://wccftech.com/red-dead-redemption-2-pc-performance-explored-finally/',
  date: '2019-11-10',
  method: ['Média de três passagens de 128 s na última cena do benchmark integrado, com FrameView', 'Mean of three 128-second runs in the final scene of the built-in benchmark, captured with FrameView'],
} as const

const openGpu = {
  name: 'Open GPU Benchmarks',
  url: 'https://opengpubenchmarks.com/llms-full.txt',
  license: 'https://creativecommons.org/licenses/by/4.0/',
} as const

const leonGpu = {
  name: 'Leon GPU',
  url: 'https://www.youtube.com/watch?v=zq2nZSHim4g',
  date: '2026-12-07',
  method: ['Comparativo em vídeo com médias publicadas na descrição', 'Video comparison with average FPS published in the description'],
} as const

export type PublicBenchmark = BenchmarkRig & {
  game: string
  source: {name: string; url: string; date?: string; license?: string; method?: readonly [string, string]}
  cpu: string
  gpu: string
  gpuModel?: string
  ram: string
  ramGB?: number
  drive?: 'ssd' | 'hdd'
  os: string
  quality?: 0 | 1 | 2 | 3
  customPreset?: boolean
  presetLabel?: readonly [string, string]
  fps: number
  approximate?: boolean
  statistic?: 'median'
  low?: number
  native?: boolean
  rayTracing?: boolean
  frameGeneration?: boolean
  comparisonSeries?: string
}

const forza = {
  game: 'forza-horizon-6', source: techSpot, cpu: 'AMD Ryzen 7 9800X3D', ram: 'DDR5-6000 CL30',
  drive: 'ssd', os: 'Windows 11 25H2', quality: 2, native: true, rayTracing: false, frameGeneration: false,
  comparisonSeries: 'techspot-forza-native-high',
} as const
const redDead = {
  game: 'red-dead-redemption-2', source: wccftech, cpu: 'Intel Core i9-9900K', ram: '16 GB DDR4-3200',
  ramGB: 16, drive: 'ssd', os: 'Windows 10 1903', quality: 2, customPreset: true, rayTracing: false,
} as const
const cyberpunk = {
  game: 'cyberpunk-2077',
  source: {...openGpu, method: techSpot.method},
  ram: 'DDR5-6000', os: 'Windows', native: true, rayTracing: false, frameGeneration: false,
} as const
const cyberpunk2080 = {
  ...cyberpunk, cpu: 'AMD Ryzen 7 9800X3D', gpu: 'RTX 2080 Ti', gpuModel: 'Zotac RTX 2080 Ti Blower',
} as const
const cyberpunk5080 = {
  ...cyberpunk, cpu: 'AMD Ryzen 9 9950X3D', gpu: 'RTX 5080', gpuModel: 'RTX 5080 Founders Edition',
} as const
const helldivers = {
  game: 'helldivers-2', source: openGpu, cpu: 'Steam Machine', gpu: 'Steam Machine', ram: '32 GB DDR5-5600',
  ramGB: 32, os: 'Linux', resolution: 1080, native: true, frameGeneration: false,
} as const
const leon = {
  source: leonGpu, cpu: 'AMD Ryzen 5 7500F', ram: '32 GB', ramGB: 32,
  os: '', resolution: 1080, quality: 2, native: true, comparisonSeries: 'leongpu-desktop-review',
} as const
const leonRedDead = {
  ...leon, game: 'red-dead-redemption-2', customPreset: true, presetLabel: ['Alto/Ultra','High/Ultra'],
} as const

const measurements: PublicBenchmark[] = [
  ...additionalMeasurements,
  {...leon, game:'forza-horizon-6', gpu:'GTX 1660 Super', fps:44},
  {...leon, game:'forza-horizon-6', gpu:'RTX 3050 6 GB', fps:44},
  {...leonRedDead, gpu:'GTX 1660 Super', fps:61},
  {...leonRedDead, gpu:'RTX 3050 6 GB', fps:54},
  {...leon, game:'counter-strike-2', gpu:'GTX 1660 Super', fps:180},
  {...leon, game:'counter-strike-2', gpu:'RTX 3050 6 GB', fps:147},
  {...forza, gpu:'RTX 3060 Ti', resolution:1080, fps:104},
  {...forza, gpu:'Radeon RX 7600 XT', resolution:1080, fps:94},
  {...forza, gpu:'Intel Arc B580', resolution:1080, fps:121},
  {...forza, gpu:'RTX 5050', resolution:1080, fps:87},
  {...forza, gpu:'RTX 3060 Ti', resolution:1440, fps:79},
  {...forza, gpu:'Radeon RX 7600 XT', resolution:1440, fps:76},
  {...forza, gpu:'Intel Arc B580', resolution:1440, fps:98},
  {...forza, gpu:'RTX 5050', resolution:1440, fps:71},
  {...forza, gpu:'RTX 5080', resolution:2160, fps:143},
  {...redDead, gpu:'GTX 1660', resolution:1080, fps:54},
  {...redDead, gpu:'GTX 1060 6 GB', resolution:1080, fps:41},
  {...redDead, gpu:'Radeon RX 580', gpuModel:'MSI Radeon RX 580 Armor 8 GB', resolution:1080, fps:51},
  {...redDead, gpu:'RTX 2060 Super', resolution:1080, fps:82},
  {...redDead, gpu:'GTX 1660', resolution:1440, fps:40},
  {...redDead, gpu:'Radeon RX 580', gpuModel:'MSI Radeon RX 580 Armor 8 GB', resolution:1440, fps:39},
  {...cyberpunk2080, resolution:1080, quality:0, fps:169.23, low:135.5},
  {...cyberpunk2080, resolution:1080, quality:2, fps:117.73, low:93.55},
  {...cyberpunk2080, resolution:1080, quality:3, fps:105.84, low:83.61},
  {...cyberpunk2080, resolution:1440, quality:2, fps:78.62, low:66.29},
  {...cyberpunk2080, resolution:1440, quality:3, fps:66.01, low:52.12},
  {...cyberpunk2080, resolution:2160, quality:2, fps:37.64, low:31.59},
  {...cyberpunk5080, resolution:1080, quality:2, fps:193.64, low:131.31},
  {...cyberpunk5080, resolution:1440, quality:2, fps:179.13, low:136.21},
  {...cyberpunk5080, resolution:2160, quality:2, fps:91.48, low:76.8},
  {...helldivers, quality:0, fps:124.5, low:108.52},
  {...helldivers, quality:1, fps:89.7, low:80.68},
  {...helldivers, quality:2, fps:79.3, low:68.46},
]

export function rankPublicMeasurements(game: string, pc: PC, target: Target) {
  return rankBenchmarkRigs(measurements.filter(item => item.game === game), pc, target)
}

export function countPublicMeasurements(game: string) {
  return measurements.filter(item => item.game === game).length
}

// A series marks results from a documented shared test bench. Standalone runs
// cannot establish the effect of swapping a component.
export function measuredUpgrade(game: string, pc: PC, target: Target) {
  const rows = rankPublicMeasurements(game, pc, target).filter(row=>
    row.comparisonSeries && row.resolution && row.quality!==undefined && !row.approximate && !row.statistic)
  const parts = ['gpu','cpu','ramGB','drive'] as const
  const pairs = rows.flatMap(before => rows.flatMap(after => {
    if (before.comparisonSeries!==after.comparisonSeries || before.resolution!==after.resolution ||
        before.quality!==after.quality || after.fps<=before.fps) return []
    const changes = parts.filter(part=>before[part]!==after[part])
    if (changes.length!==1) return []
    const part = changes[0]
    if (!before[part] || !after[part]) return []
    return [{before,after,part}]
  }))
  const selected = {...pc,ramGB:pc.ram}
  return pairs.find(({before,part})=>before[part]===selected[part]) ?? pairs[0]
}

const storageSource = 'https://www.pcworld.com/article/2612388/the-truth-about-pc-gaming-on-ssd-vs-hdd-tested.html'
const loadingTimes: Record<string,{ssd:number;hdd:number;scene:readonly [string,string]}> = {
  'cyberpunk-2077':{ssd:6,hdd:63,scene:['carregar um jogo salvo no bar','loading a bar save']},
  'marvel-rivals':{ssd:8,hdd:67,scene:['abrir a área de treino até a seleção de personagem','loading the practice area to character selection']},
}
export function measuredLoading(game: string) {
  const row = loadingTimes[game]
  return row?{...row,source:storageSource}:undefined
}
