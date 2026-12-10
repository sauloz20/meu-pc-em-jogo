import { CPUs, type CPU, type PC } from './data.ts'
import { cpuInfo } from './hardware-catalog.ts'

export type DDR = 'DDR3'|'DDR4'|'DDR5'
export type Format = 'Micro-ATX'|'ATX'|'Mini-ITX'

type Board = {
  id: string; name: string; socket: string; ddr: DDR; maxGB: number; slots: number; format: Format
  cpus: CPU[]; source: string; pending?: boolean
}
const am4: CPU[] = ['AMD Ryzen 5 3600','AMD Ryzen 7 3700X','AMD Ryzen 5 4600G','AMD Ryzen 5 5500','AMD Ryzen 5 5600','AMD Ryzen 5 5600G','AMD Ryzen 5 5600X','AMD Ryzen 7 5700G','AMD Ryzen 7 5700X','AMD Ryzen 7 5800X3D']
const am5: CPU[] = ['AMD Ryzen 5 7500F','AMD Ryzen 5 7600','AMD Ryzen 7 7700','AMD Ryzen 7 7800X3D','AMD Ryzen 7 9800X3D']
const lga1700: CPU[] = ['Intel Core i3-12100F','Intel Core i5-12400F','Intel Core i5-13400F']

export const boards: Board[] = [
  {id:'h81m-s1',name:'Gigabyte GA-H81M-S1 (rev. 3.x)',socket:'LGA1150',ddr:'DDR3',maxGB:16,slots:2,format:'Micro-ATX',cpus:['Intel Core i5-4430','Intel Core i7-4770','Intel Core i7-4770K'],source:'https://www.gigabyte.com/br/Motherboard/GA-H81M-S1-rev-3x/sp'},
  {id:'a520m-a-pro',name:'MSI A520M-A PRO',socket:'AM4',ddr:'DDR4',maxGB:64,slots:2,format:'Micro-ATX',cpus:am4,source:'https://www.msi.com/Motherboard/A520M-A-PRO/Specification'},
  {id:'b760m-ddr4',name:'MSI PRO B760M-A WIFI DDR4',socket:'LGA1700',ddr:'DDR4',maxGB:128,slots:4,format:'Micro-ATX',cpus:lga1700,source:'https://www.msi.com/Motherboard/PRO-B760M-A-WIFI-DDR4/Specification'},
  {id:'b760m-ddr5',name:'MSI PRO B760M-A WIFI (DDR5)',socket:'LGA1700',ddr:'DDR5',maxGB:256,slots:4,format:'Micro-ATX',cpus:lga1700,source:'https://www.msi.com/Motherboard/PRO-B760M-A-WIFI/Specification'},
  {id:'b650m-a-wifi',name:'MSI PRO B650M-A WIFI',socket:'AM5',ddr:'DDR5',maxGB:256,slots:4,format:'Micro-ATX',cpus:am5,source:'https://www.msi.com/Motherboard/PRO-B650M-A-WIFI/Specification'},
]
export const desktopCPUs = Object.keys(CPUs).filter(cpu=>cpuInfo(cpu).kind==='desktop').sort()
const common = [{modules:1,perModule:8},{modules:2,perModule:4},{modules:2,perModule:8},{modules:2,perModule:16},{modules:2,perModule:32}]
export const memoryKits = {
  DDR3:[...common.slice(0,3),{modules:1,perModule:4}],
  DDR4:common,
  DDR5:[...common.filter(kit=>kit.perModule>=8),{modules:2,perModule:24},{modules:2,perModule:48},{modules:2,perModule:64}],
} as const

export type Accessories = { cooler:string; psu:string; caseModel:string; fans:number; extras:string }
export const emptyAccessories: Accessories = {cooler:'',psu:'',caseModel:'',fans:0,extras:''}
export type Build = PC & {
  accessories: Accessories
  boardId: string; kitId: string; caseFormat: Format|''; caseLimit: number; gpuLength: number
  psuWatts: number; requiredWatts: number; psu8pin: number|null; gpu8pin: number|null
}
export const emptyBuild: Build = {accessories:emptyAccessories,cpu:'',gpu:'',ram:0,drive:'',boardId:'',kitId:'',caseFormat:'',caseLimit:0,gpuLength:0,psuWatts:0,requiredWatts:0,psu8pin:null,gpu8pin:null}
const manualBoards: Board[] = (['DDR3','DDR4','DDR5'] as DDR[]).map(ddr=>({
  id:'manual-'+ddr,name:ddr,socket:'',ddr,maxGB:0,slots:0,format:'Micro-ATX',cpus:[],source:'',pending:true,
}))
export function compatibleBoards(cpu:PC['cpu']) {
  if(!cpu || !Object.hasOwn(CPUs,cpu) || cpuInfo(cpu).kind!=='desktop') return []
  const listed = boards.filter(board=>board.cpus.includes(cpu))
  return listed.length ? listed : manualBoards
}
export const boardById = (id: string) => boards.find(board=>board.id===id) ?? manualBoards.find(board=>board.id===id)
export function availableKits(cpu:PC['cpu'], boardId:string) {
  const choices = compatibleBoards(cpu)
  const active = choices.find(board=>board.id===boardId)
  const types = [...new Set(choices.map(board=>board.ddr))]
  const selected = active ? [active] : types.length===1 ? choices : []
  if (!selected.length) return []
  const ddr = selected[0].ddr
  return memoryKits[ddr].map(kit=>({...kit,ddr,capacity:kit.modules*kit.perModule,id:ddr+'-'+kit.modules+'x'+kit.perModule}))
    .filter(kit=>selected.some(board=>board.pending || (kit.modules<=board.slots&&kit.capacity<=board.maxGB)))
}
export function normalizeBuild(value: Partial<Build>): Build {
  const next: Build = {...emptyBuild,...value}
  const validBoard = compatibleBoards(next.cpu).find(board=>board.id===next.boardId)
  next.boardId = validBoard?.id ?? ''
  const kits = availableKits(next.cpu,next.boardId)
  const selected = kits.find(kit=>kit.id===next.kitId)
  if (next.kitId || next.boardId) {
    next.kitId = selected?.id ?? ''
    next.ram = selected?.capacity ?? 0
  }
  return next
}
export function updatePlatform(build:Build, update: Partial<Build>): Build {
  const next = normalizeBuild({...build,...update})
  if (update.cpu!==undefined && update.cpu!==build.cpu && !next.kitId) next.ram = 0
  return next
}
export const buildReady = (build:Build) => Boolean(build.boardId && build.kitId && build.cpu && build.gpu && build.ram)

type Check = 'pass'|'fail'|'pending'
function fits(limit:number|null, demand:number|null):Check {
  return limit===null||demand===null?'pending':limit>=demand?'pass':'fail'
}
const formats: Record<Format,number> = {'Mini-ITX':1,'Micro-ATX':2,ATX:3}
export function checkBuild(build:Build) {
  const board = boardById(build.boardId)
  return {
    platform: build.boardId&&build.kitId&&!board?.pending ? (availableKits(build.cpu,build.boardId).some(kit=>kit.id===build.kitId)&&compatibleBoards(build.cpu).some(item=>item.id===build.boardId)?'pass':'fail') : 'pending',
    caseBoard: fits(build.caseFormat?formats[build.caseFormat]:null,board&&!board.pending?formats[board.format]:null),
    clearance: fits(build.caseLimit||null,build.gpuLength||null),
    power: fits(build.psuWatts||null,build.requiredWatts||null),
    connectors: fits(build.psu8pin,build.gpu8pin),
  } satisfies Record<string,Check>
}
