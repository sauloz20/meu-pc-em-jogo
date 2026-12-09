import { CPUs, GPUs, type Game, type PC, type Target } from './data.ts'

export type Status = 'pass' | 'fail' | 'unknown'
type Part = 'cpu' | 'gpu' | 'ram' | 'drive'
const unsupportedForza = new Set(['GTX 770 2 GB','Radeon R9 280','GTX 1050 Ti','GTX 1060 6 GB','GTX 1070','Radeon RX 480','Radeon RX 570','Radeon RX 580'])

function compare<T extends string>(selected: T | '', references: T[], catalog: Record<T, number | null>): Status {
  if (!selected) return 'unknown'
  if (references.includes(selected)) return 'pass'
  const value = catalog[selected]
  const thresholds = references.map(name => catalog[name] ?? Infinity)
  if (value == null) return 'unknown'
  if (value >= Math.max(...thresholds)) return 'pass'
  return value < Math.min(...thresholds) ? 'fail' : 'unknown'
}

function assess(game: Game, pc: PC, requirement: Game['minimum']): Record<Part, Status> {
  return {
    cpu: compare(pc.cpu, requirement.cpu, CPUs),
    gpu: game.id === 'forza-horizon-6' && unsupportedForza.has(pc.gpu) ? 'fail' : compare(pc.gpu, requirement.gpu, GPUs),
    ram: pc.ram === 0 ? 'unknown' : pc.ram >= requirement.ram ? 'pass' : 'fail',
    drive: !game.ssd || pc.drive === 'ssd' ? 'pass' : pc.drive === 'hdd' ? 'fail' : 'unknown',
  }
}

const meets = (checks: Record<Part, Status>) => Object.values(checks).every(value => value === 'pass')

export function analyze(game: Game, pc: PC, target: Target) {
  const exact = game.profiles.find(profile =>
    profile.resolution === target.resolution && profile.quality === target.quality && profile.fps === target.fps)
  const higher = game.profiles.find(profile =>
    profile.resolution >= target.resolution && profile.quality >= target.quality && profile.fps >= target.fps)
  const profile = exact ?? higher
  const requirements = profile?.requirements ?? game.minimum
  const checks = assess(game, pc, requirements)
  const minimum = assess(game, pc, game.minimum)
  const recommended = assess(game, pc, game.recommended)
  const minimumFailed = Object.values(minimum).some(value => value === 'fail')
  const verdict: 'incomplete' | 'minimumGap' | 'aligned' | 'targetGap' | 'unknown' = !pc.cpu || !pc.gpu || !pc.ram ? 'incomplete' :
    minimumFailed ? 'minimumGap' :
    profile && meets(checks) ? 'aligned' :
    exact && Object.values(checks).some(value => value === 'fail') ? 'targetGap' : 'unknown'
  const alternative = game.profiles.find(option =>
    option.resolution <= target.resolution && option.quality <= target.quality &&
    (option.resolution < target.resolution || option.quality < target.quality || option.fps < target.fps) &&
    meets(assess(game, pc, option.requirements)))
  return { verdict, profile, exact, checks, minimum, recommended, requirements, alternative }
}


