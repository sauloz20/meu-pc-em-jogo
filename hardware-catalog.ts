import { cpuCatalog } from './cpu-catalog.ts'
import { gpuCatalog } from './gpu-catalog.ts'
import type { HardwareBrand, HardwareKind } from './catalog-types.ts'

const cpuModels = new Map(cpuCatalog.map(([name,brand,kind])=>[name,{brand,kind}]))
const gpuModels = new Map(gpuCatalog.map(([name,brand,kind])=>[name,{brand,kind}]))

export const cpuNames = [...cpuModels.keys()]
export const gpuNames = [...gpuModels.keys()]
export function cpuInfo(name:string): {brand:HardwareBrand;kind:HardwareKind} {
  return cpuModels.get(name) ?? {brand:name.startsWith('AMD')?'AMD':'Intel',kind:name.includes('(Laptop)')?'mobile':'desktop'}
}
export function gpuInfo(name:string): {brand:HardwareBrand;kind:HardwareKind} {
  return gpuModels.get(name) ?? {
    brand:/^(AMD|ATI|Radeon)/.test(name)?'AMD':/^Intel/.test(name)?'Intel':'NVIDIA',
    kind:name.includes('(Laptop)')?'mobile':name.includes('(Integrated)')?'integrated':'desktop',
  }
}
export const searchableName = (text:string) => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'')
export const nameMatches = (name:string, query:string) => query.trim().split(/\s+/).every(term=>searchableName(name).includes(searchableName(term)))
