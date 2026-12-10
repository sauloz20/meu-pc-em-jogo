import { CPUs, GPUs, ratedGPUs, type CPU, type Game, type PC, type Requirements, type Target } from './data.ts'

export type Status = 'pass' | 'fail' | 'unknown'
export type Part = 'cpu' | 'gpu' | 'ram' | 'drive'
export type Verdict = 'incomplete' | 'minimumGap' | 'aligned' | 'targetGap' | 'unknown'
export type CatalogStatus = 'incomplete' | 'aligned' | 'recommended' | 'minimum' | 'below' | 'unknown'
const unsupportedForza = new Set(['GTX 770 2 GB','Radeon R9 280','Radeon HD 7790 2 GB','Radeon R7 370 2 GB','Radeon R9 290','GTX 950','GTX 960 2 GB','GTX 970','GTX 1050 Ti','GTX 1060 3 GB','GTX 1060 6 GB','GTX 1070','Radeon RX 470','Radeon RX 480','Radeon RX 570','Radeon RX 580','Radeon RX 580 4 GB'])

function compare<T extends string>(selected: T | '', references: T[], catalog: Record<T, number | null>): Status {
  if (!selected || !references.length) return 'unknown'
  if (references.includes(selected)) return 'pass'
  const value = catalog[selected]
  const thresholds = references.map(name => catalog[name] ?? Infinity)
  if (value == null) return 'unknown'
  if (value >= Math.max(...thresholds)) return 'pass'
  return value < Math.min(...thresholds) ? 'fail' : 'unknown'
}

// Base clock and core count from AMD's Ryzen 5 5500 specifications.
const verifiedCPUs: Partial<Record<CPU, { cores: number; baseGHz: number }>> = {
  'AMD Ryzen 5 5500': { cores: 6, baseGHz: 3.6 },
}

export function assess(game: Game, pc: PC, requirement: Requirements): Record<Part, Status> {
  const cpuSpec = pc.cpu ? verifiedCPUs[pc.cpu] : undefined
  const cpuBaseline = requirement.cpuBaseline
  const cpu = cpuSpec && cpuBaseline
    ? (cpuSpec.cores >= cpuBaseline.cores && cpuSpec.baseGHz >= cpuBaseline.baseGHz ? 'pass' : 'fail')
    : compare(pc.cpu, requirement.cpu, CPUs)
  let gpu = compare(pc.gpu, requirement.gpu, GPUs)
  if (pc.gpu && (requirement.gpuRule==='any' || (requirement.gpuRule==='dx11-1gb' && ratedGPUs[pc.gpu]!=null))) gpu = 'pass'
  if (game.id === 'forza-horizon-6' && unsupportedForza.has(pc.gpu)) gpu = 'fail'
  return {
    cpu,
    gpu,
    ram: !pc.ram || requirement.ram == null ? 'unknown' : pc.ram >= requirement.ram ? 'pass' : 'fail',
    drive: !(requirement.ssd || game.ssd) || pc.drive === 'ssd' ? 'pass' : pc.drive === 'hdd' ? 'fail' : 'unknown',
  }
}
const allPass = (checks: Record<Part, Status>) => Object.values(checks).every(value => value === 'pass')
const anyFail = (checks: Record<Part, Status>) => Object.values(checks).some(value => value === 'fail')
export const completePC = (pc: PC) => Boolean(pc.cpu && pc.gpu && pc.ram)

export function analyze(game: Game, pc: PC, target: Target) {
  const exact = game.profiles.find(profile =>
    profile.resolution === target.resolution && profile.quality === target.quality && profile.fps === target.fps)
  const higher = game.profiles.find(profile =>
    profile.resolution >= target.resolution && profile.quality >= target.quality && profile.fps >= target.fps)
  const profile = exact ?? higher
  const minimum = assess(game, pc, game.minimum)
  const minimumFailed = anyFail(minimum)
  const recommended = game.recommended ? assess(game, pc, game.recommended) : undefined
  const requirements = minimumFailed ? game.minimum : profile?.requirements ?? game.minimum
  const checks = assess(game, pc, requirements)
  const verdict: Verdict = !completePC(pc) ? 'incomplete' :
    minimumFailed ? 'minimumGap' :
    profile && allPass(checks) ? 'aligned' :
    exact && anyFail(checks) ? 'targetGap' : 'unknown'
  const alternative = game.profiles.find(option =>
    option.resolution <= target.resolution && option.quality <= target.quality && option.fps <= target.fps &&
    (option.resolution < target.resolution || option.quality < target.quality || option.fps < target.fps) &&
    allPass(assess(game, pc, option.requirements)))
  return { verdict, profile, exact, checks, minimum, recommended, requirements, alternative }
}

export function catalogStatus(game: Game, pc: PC, target: Target): CatalogStatus {
  const result = analyze(game, pc, target)
  if (result.verdict === 'incomplete' || result.verdict === 'aligned') return result.verdict
  if (result.verdict === 'minimumGap') return 'below'
  if (result.recommended && allPass(result.recommended)) return 'recommended'
  return allPass(result.minimum) ? 'minimum' : 'unknown'
}
