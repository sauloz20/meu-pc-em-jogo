import type { PC, Target } from './data.ts'
import { compareRequirementModels } from './requirement-comparison.ts'

export type BenchmarkRig = {
  cpu: string
  gpu: string
  ramGB?: number
  drive?: 'ssd' | 'hdd'
  resolution?: number
  quality?: number
  customPreset?: boolean
}

export function compareBenchmarkPart(part: 'cpu' | 'gpu', tested: string, selected: string) {
  if (!selected || !tested) return undefined
  return compareRequirementModels(part, tested, [selected])[0]
}

export function matchesBenchmarkSetup(rig: BenchmarkRig, pc: PC, target: Target) {
  return Boolean(pc.cpu && pc.gpu && pc.ram && pc.drive &&
    rig.cpu === pc.cpu && rig.gpu === pc.gpu && rig.ramGB === pc.ram && rig.drive === pc.drive &&
    rig.resolution === target.resolution && rig.quality === target.quality && !rig.customPreset)
}

function partDistance(part: 'cpu' | 'gpu', tested: string, selected: string) {
  if (!selected) return 0
  if (selected === tested) return 0
  const comparison = compareBenchmarkPart(part, tested, selected)
  if (!comparison?.selectedValue || !comparison.referenceValue || comparison.metric === 'cores') return 1
  return .2 + Math.min(.8, Math.abs(Math.log2(comparison.selectedValue / comparison.referenceValue)) * .8)
}

export function rankBenchmarkRigs<T extends BenchmarkRig>(rigs: readonly T[], pc: PC, target: Target) {
  const score = (rig: BenchmarkRig) => {
    if (matchesBenchmarkSetup(rig, pc, target)) return -1
    const ramDistance = !pc.ram ? 0 : !rig.ramGB ? 1 : Math.min(1, Math.abs(Math.log2(rig.ramGB / pc.ram)))
    const presetDistance = rig.customPreset || rig.quality === undefined ? .8 : Math.abs(rig.quality - target.quality) / 3
    const resolutionDistance = rig.resolution ? Math.min(1.5, Math.abs(Math.log2(rig.resolution / target.resolution))) : 1.5
    return 64 * Number(Boolean(pc.gpu && rig.gpu !== pc.gpu)) + 16 * resolutionDistance +
      12 * partDistance('gpu', rig.gpu, pc.gpu) + 8 * partDistance('cpu', rig.cpu, pc.cpu) +
      6 * presetDistance + 2 * ramDistance + Number(Boolean(pc.drive && rig.drive !== pc.drive))
  }
  return rigs.map(rig => ({rig, distance: score(rig)}))
    .sort((first, second) => first.distance - second.distance).map(entry => entry.rig)
}
