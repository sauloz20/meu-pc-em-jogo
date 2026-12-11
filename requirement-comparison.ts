import { cpuSpecs, gpuSpecs } from './comparison-data.ts'

type HardwareMetric = 'cpu-index' | 'gpu-index' | 'cinebench-r23' | 'cores'
type HardwareComparison = {
  reference: string
  sameModel: boolean
  metric?: HardwareMetric
  selectedValue?: number
  referenceValue?: number
  difference?: number
  source?: string
}

const processors: Partial<Record<string, { overall?: number; cores?: number }>> = cpuSpecs
const graphics = gpuSpecs as Partial<Record<string, { raster?: number }>>
const cinebenchComparisons = [{
  first: 'Intel Core i5-2500K', firstScore: 2450,
  second: 'AMD Ryzen 5 5500', secondScore: 10940,
  source: 'https://www.cpu-monkey.com/en/compare_cpu-intel_core_i5_2500k-vs-amd_ryzen_5_5500',
}]

export function compareRequirementModels(part: 'cpu' | 'gpu', selected: string, references: string[]): HardwareComparison[] {
  return [...new Set(references)].map(reference => {
    const sameModel = selected === reference
    if (part === 'cpu') {
      const benchmark = cinebenchComparisons.find(({ first, second }) =>
        (first === reference && second === selected) || (first === selected && second === reference))
      if (benchmark) {
        const forward = selected === benchmark.second
        const selectedValue = forward ? benchmark.secondScore : benchmark.firstScore
        const referenceValue = forward ? benchmark.firstScore : benchmark.secondScore
        return { reference, sameModel, metric: 'cinebench-r23', selectedValue, referenceValue,
          difference: (selectedValue - referenceValue) / referenceValue * 100, source: benchmark.source }
      }
    }
    const selectedIndex = part === 'cpu' ? processors[selected]?.overall : graphics[selected]?.raster
    const referenceIndex = part === 'cpu' ? processors[reference]?.overall : graphics[reference]?.raster
    const hasIndex = Boolean(selectedIndex && referenceIndex)
    const metric = hasIndex ? (part === 'cpu' ? 'cpu-index' : 'gpu-index') : 'cores'
    const selectedValue = hasIndex ? selectedIndex : part === 'cpu' ? processors[selected]?.cores : undefined
    const referenceValue = hasIndex ? referenceIndex : part === 'cpu' ? processors[reference]?.cores : undefined

    if (!selectedValue || !referenceValue) return { reference, sameModel }
    return {
      reference, sameModel, metric, selectedValue, referenceValue,
      difference: (selectedValue - referenceValue) / referenceValue * 100,
    }
  })
}
