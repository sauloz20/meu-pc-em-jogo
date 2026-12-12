import { CPUs, games, GPUs, type Game, type PC, type Target } from './data.ts'

export const benchmarkQualities=['Low','Medium','High','Ultra']
export const upscalingModes=['Off','DLSS','FSR','XeSS','TSR','Other'] as const
export type Upscaling=typeof upscalingModes[number]
export type Benchmark = {
  game:string;cpu:string;gpu:string;ram:number;drive:'ssd'|'hdd';resolution:number;quality:string;fps:number;
  method:string;version:string;evidence:string;rayTracing?:boolean;upscaling?:Upscaling;upscalingPreset?:string;frameGeneration?:boolean;link?:string
}
export const benchmarkRepository='https://github.com/sauloz20/meu-pc-em-jogo'

export function benchmarkRequestURL(game: Game, pc: PC, target: Target) {
  const resolution = target.resolution===2160?'4K':target.resolution+'p'
  const body = [
    '## Configuração solicitada / Requested setup',
    '- Game: '+game.name+' ('+game.id+')',
    '- CPU: '+(pc.cpu||'Não informado / Not reported'),
    '- GPU: '+(pc.gpu||'Não informada / Not reported'),
    '- RAM: '+(pc.ram?pc.ram+' GB':'Não informada / Not reported'),
    '- Drive: '+(pc.drive.toUpperCase()||'Não informado / Not reported'),
    '- Target: '+resolution+' / '+benchmarkQualities[target.quality]+' / '+target.fps+' FPS',
  ].join('\n')
  return benchmarkRepository+'/issues/new?'+new URLSearchParams({title:'[Benchmark request] '+game.name,body})
}

export function evidenceURL(value:string) {
  try {return new URL(value).protocol==='https:'} catch {return false}
}

export function reviewedReports(payload:unknown):Benchmark[] {
  if(!Array.isArray(payload)) return []
  return payload.flatMap(issue=>{
    if(!issue || issue.pull_request || !Number.isInteger(issue.number) || issue.number<1 || typeof issue.body!=='string') return []
    const source=issue.body.split('```json')[1]?.split('```')[0]
    if(!source) return []
    try {
      const item=JSON.parse(source) as Benchmark
      if(!games.some(game=>game.id===item.game)||typeof item.cpu!=='string'||!Object.hasOwn(CPUs,item.cpu)||
        typeof item.gpu!=='string'||!Object.hasOwn(GPUs,item.gpu)||!Number.isInteger(item.ram)||item.ram<1||item.ram>1024||
        (item.drive!=='ssd'&&item.drive!=='hdd')||!benchmarkQualities.includes(item.quality)||![720,1080,1440,2160].includes(item.resolution)||
        typeof item.method!=='string'||!item.method.trim()||typeof item.version!=='string'||!item.version.trim()||
        typeof item.evidence!=='string'||!evidenceURL(item.evidence)||!Number.isFinite(item.fps)||item.fps<=0||item.fps>1000) return []
      return [{
        ...item,link:benchmarkRepository+'/issues/'+issue.number,
        rayTracing:typeof item.rayTracing==='boolean'?item.rayTracing:undefined,
        frameGeneration:typeof item.frameGeneration==='boolean'?item.frameGeneration:undefined,
        upscaling:upscalingModes.includes(item.upscaling as Upscaling)?item.upscaling:undefined,
        upscalingPreset:typeof item.upscalingPreset==='string'?item.upscalingPreset.trim().slice(0,80):undefined,
      }]
    } catch { return [] }
  })
}

let cachedReports:Benchmark[]|undefined
export async function loadReviewedReports(signal:AbortSignal) {
  if(cachedReports) return cachedReports
  const reports:Benchmark[]=[]
  for(let page=1;;page++) {
    const response=await fetch('https://api.github.com/repos/sauloz20/meu-pc-em-jogo/issues?state=all&labels=benchmark-reviewed&per_page=100&page='+page,{signal})
    if(!response.ok) throw new Error('Benchmark feed unavailable')
    const payload:unknown=await response.json()
    if(!Array.isArray(payload)) throw new Error('Invalid benchmark feed')
    reports.push(...reviewedReports(payload))
    if(payload.length<100) break
  }
  cachedReports=reports
  return reports
}
