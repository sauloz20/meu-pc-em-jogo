import { CPUs, GPUs, type Game, type GPU, type PC, type Target } from './data.ts'
import { analyze, assess, catalogStatus, type CatalogStatus } from './engine.ts'
import { availableKits, boards, emptyBuild, type Build, type DDR } from './platform.ts'

const verifiedCards:GPU[] = ['GTX 1650','GTX 1660 Super','Radeon RX 6600','RTX 3060 Ti','Radeon RX 6700 XT','RTX 4060','RTX 5070']
const availableRAM = [8,12,16,24,32,48,64,96,128]
const weight:Record<CatalogStatus,number> = {aligned:4,recommended:3,minimum:2,unknown:0,below:0,incomplete:0}
const fits = (status:CatalogStatus) => weight[status]>0
export const partPriceKeys = ['cpu','gpu','board','ram','ssd','psu','case'] as const
export type PriceKey = typeof partPriceKeys[number]
export type Quotes = Partial<Record<PriceKey,string>>
export type Upgrade = { part:'cpu'|'gpu'|'ram'|'drive'; partLabel:string; next:PC; gains:number }

export function quoteTotal(quote:Quotes) {
  const values = partPriceKeys.map(key=>quote[key]?.trim())
  if(values.some(value=>!value||!Number.isFinite(Number(value))||Number(value)<0)) return null
  return values.reduce((total,item)=>total+Number(item),0)
}

export function optionsForGame(game:Game,pc:PC,target:Target,library:Game[],selectedBoard?:Build) {
  const result = analyze(game,pc,target)
  const meaningful = result.verdict==='targetGap' || result.verdict==='minimumGap'
  if(!meaningful) return []
  const actualBoard = selectedBoard?.boardId ? boards.find(board=>board.id===selectedBoard.boardId) : undefined
  const allowedKits = selectedBoard ? availableKits(pc.cpu,selectedBoard.boardId) : []
  const picks = {
    gpu: result.requirements.gpu.filter(candidate=>candidate!==pc.gpu).slice(0,3)
      .map(gpu=>({next:{...pc,gpu},partLabel:gpu})),
    cpu: result.requirements.cpu.filter(candidate=>candidate!==pc.cpu&&(!actualBoard||actualBoard.cpus.includes(candidate)))
      .map(cpu=>({next:{...pc,cpu},partLabel:cpu})),
    ram: (()=>{const needed=result.requirements.ram ?? Infinity;const ram=(actualBoard?allowedKits.map(kit=>kit.capacity).sort((a,b)=>a-b):availableRAM).find(size=>size>=needed);return ram?[{next:{...pc,ram},partLabel:ram+' GB'}]:[]})(),
    drive: [{next:{...pc,drive:'ssd' as const},partLabel:'SSD'}],
  }
  return (['gpu','cpu','ram','drive'] as const).filter(part=>result.checks[part]==='fail').flatMap(part=>picks[part]
    .filter(({next})=>assess(game,next,result.requirements)[part]==='pass')
    .map(({next,partLabel})=>({part,partLabel,next,gains:library.filter(item=>weight[catalogStatus(item,next,target)]>weight[catalogStatus(item,pc,target)]).length,
      meetsTarget:catalogStatus(game,next,target)==='aligned'})))
    .sort((a,b)=>Number(b.meetsTarget)-Number(a.meetsTarget)||b.gains-a.gains)
}

export function suggestBuilds(games:Game[],target:Target,allowed:'any'|DDR) {
  if(!games.length) return []
  const referenceGPUs = [...new Set([...verifiedCards,...games.flatMap(game=>[
    ...game.minimum.gpu,...(game.recommended?.gpu ?? []),...game.profiles.flatMap(profile=>profile.requirements.gpu)
  ])])]
  const plans = new Map<DDR,{build:Build; results:{game:Game;status:CatalogStatus}[]; score:number; strength:number; met:number; targetCount:number; ddr:DDR}>()
  for(const board of boards) {
    if(allowed!=='any'&&board.ddr!==allowed) continue
    for(const cpu of board.cpus) {
      for(const kit of availableKits(cpu,board.id).filter(kit=>[8,16,32].includes(kit.capacity))) {
        for(const gpu of referenceGPUs) {
          const build:Build = {...emptyBuild,cpu,gpu,boardId:board.id,ram:kit.capacity,kitId:kit.id,drive:'ssd'}
          const results = games.map(game=>({game,status:catalogStatus(game,build,target)}))
          const targetCount = results.filter(result=>result.status==='aligned').length
          const met = results.filter(result=>fits(result.status)).length
          const score = results.reduce((sum,result)=>sum+weight[result.status],0)
          const strength = (CPUs[cpu] ?? 0)+(GPUs[gpu] ?? 0)+kit.capacity/8
          const current=plans.get(board.ddr)
          if(score && (!current||score>current.score||(score===current.score&&strength<current.strength))) {
            plans.set(board.ddr,{build,results,score,strength,met,targetCount,ddr:board.ddr})
          }
        }
      }
    }
  }
  return [...plans.values()].sort((a,b)=>b.score-a.score||a.strength-b.strength)
}
