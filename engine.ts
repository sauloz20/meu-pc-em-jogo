import type { CPU, Game, PC, Requirements, Target } from './data.ts'

export type Status = 'pass' | 'fail' | 'unknown'
export type Part = 'cpu' | 'gpu' | 'ram' | 'drive'
export type Verdict = 'incomplete' | 'minimumGap' | 'aligned' | 'targetGap' | 'unknown'
export type CatalogStatus = 'incomplete' | 'aligned' | 'recommended' | 'minimum' | 'below' | 'unknown'

export function publishedRequirementParts(game: Game, requirement: Requirements): Record<Part, boolean> {
  return {
    cpu: Boolean(requirement.cpu.length || requirement.cpuText || requirement.cpuBaseline),
    gpu: Boolean(requirement.gpu.length || requirement.gpuText || requirement.gpuRule),
    ram: requirement.ram !== null,
    drive: Boolean(requirement.driveSpec || requirement.ssd || game.ssd || game.ssdSuggested ||
      (requirement.space ?? game.space) !== null),
  }
}

// Models identified as older than the supported architectures in Forza Support's PC spec sheet.
const unsupportedForza = new Set(['GTX 770 2 GB','Radeon R9 280','Radeon HD 7790 2 GB','Radeon R7 370 2 GB','Radeon R9 290',
  'GTX 950','GTX 960','GTX 960 2 GB','GTX 960 4 GB','GTX 970','GTX 1050 Ti','GTX 1060','GTX 1060 3 GB','GTX 1060 6 GB',
  'GTX 1070','GTX 1070 Ti','GTX 1080','GTX 1080 Ti','Radeon RX 470','Radeon RX 470 4 GB','Radeon RX 480','Radeon RX 480 4 GB',
  'Radeon RX 570','Radeon RX 570 4 GB','Radeon RX 580','Radeon RX 580 4 GB','Radeon RX 580 8 GB','Radeon RX 580 2048SP','Radeon RX Vega 56'])

function matchModel(selected:string, references:string[]):Status {
  return selected && references.includes(selected) ? 'pass' : 'unknown'
}

function checkDrive(game:Game, pc:PC, requirement:Requirements):Status {
  if(requirement.driveSpec==='nvme' || requirement.driveSpec==='directstorage') {
    return pc.drive==='hdd' ? 'fail' : 'unknown'
  }
  if(requirement.driveSpec==='hdd7200-or-ssd') return pc.drive==='ssd' ? 'pass' : 'unknown'
  if(!requirement.ssd && !game.ssd) return 'pass'
  return pc.drive==='ssd' ? 'pass' : pc.drive==='hdd' ? 'fail' : 'unknown'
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
    : matchModel(pc.cpu, requirement.cpu)
  let gpu = matchModel(pc.gpu, requirement.gpu)
  if (pc.gpu && requirement.gpuRule==='any') gpu = 'pass'
  if (game.id === 'forza-horizon-6' && unsupportedForza.has(pc.gpu)) gpu = 'fail'
  return {
    cpu,
    gpu,
    ram: !pc.ram || requirement.ram == null ? 'unknown' : pc.ram >= requirement.ram ? 'pass' : 'fail',
    drive: checkDrive(game,pc,requirement),
  }
}
const allPass = (checks: Record<Part, Status>) => Object.values(checks).every(value => value === 'pass')
const anyFail = (checks: Record<Part, Status>) => Object.values(checks).some(value => value === 'fail')
export const completePC = (pc: PC) => Boolean(pc.cpu && pc.gpu && pc.ram)
export const sameTarget = (a:Target,b:Target) => a.resolution===b.resolution && a.quality===b.quality && a.fps===b.fps

export function lighterProfiles(game:Game,pc:PC,target:Target) {
  return game.profiles.filter(profile=>
    profile.resolution<=target.resolution && profile.quality<=target.quality && profile.fps<=target.fps &&
    !sameTarget(profile,target) && allPass(assess(game,pc,profile.requirements)))
    .sort((a,b)=>b.resolution-a.resolution||b.quality-a.quality||b.fps-a.fps)
}

export function analyze(game: Game, pc: PC, target: Target) {
  const profile = game.profiles.find(option=>sameTarget(option,target))
  const minimum = assess(game, pc, game.minimum)
  const minimumFailed = anyFail(minimum)
  const recommended = game.recommended ? assess(game, pc, game.recommended) : undefined
  const requirements = minimumFailed ? game.minimum : profile?.requirements ?? game.minimum
  const checks = assess(game, pc, requirements)
  const verdict: Verdict = !completePC(pc) ? 'incomplete' :
    minimumFailed ? 'minimumGap' :
    profile && allPass(checks) ? 'aligned' :
    profile && anyFail(checks) ? 'targetGap' : 'unknown'
  return { verdict, profile, checks, minimum, recommended, requirements, alternative:lighterProfiles(game,pc,target)[0] }
}

export function catalogStatus(game: Game, pc: PC, target: Target): CatalogStatus {
  const result = analyze(game, pc, target)
  if (result.verdict === 'incomplete' || result.verdict === 'aligned') return result.verdict
  if (result.verdict === 'minimumGap') return 'below'
  if (result.recommended && allPass(result.recommended)) return 'recommended'
  return allPass(result.minimum) ? 'minimum' : 'unknown'
}
