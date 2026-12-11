import { CPUs, type CPU, type PC } from './data.ts'
import { cpuInfo } from './hardware-catalog.ts'

export type DDR = 'DDR3'|'DDR4'|'DDR5'
export type Format = 'Micro-ATX'|'ATX'|'Mini-ITX'

type Board = {
  id: string; name: string; socket: string; ddr: DDR; maxGB: number; slots: number; format: Format
  cpus: CPU[]; source: string; cpuSource?:string; bios?:Record<string,string>; pending?: boolean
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
  {id:'tuf-b550m-plus',name:'ASUS TUF GAMING B550M-PLUS',socket:'AM4',ddr:'DDR4',maxGB:128,slots:4,format:'Micro-ATX',
    cpus:['AMD Ryzen 5 5500','AMD Ryzen 5 5600X','AMD Ryzen 7 5700X','AMD Ryzen 7 5700X3D','AMD Ryzen 7 5800X3D'],
    bios:{'AMD Ryzen 5 5500':'2423','AMD Ryzen 5 5600X':'1004','AMD Ryzen 7 5700X':'2423','AMD Ryzen 7 5700X3D':'2803','AMD Ryzen 7 5800X3D':'2423'},
    source:'https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b550m-plus/techspec/',
    cpuSource:'https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b550m-plus/helpdesk_cpu?model2Name=TUF-GAMING-B550M-PLUS'},
  {id:'tuf-b650m-plus',name:'ASUS TUF GAMING B650M-PLUS',socket:'AM5',ddr:'DDR5',maxGB:256,slots:4,format:'Micro-ATX',cpus:am5,
    bios:{'AMD Ryzen 5 7500F':'0602','AMD Ryzen 5 7600':'0602','AMD Ryzen 7 7700':'0602','AMD Ryzen 7 7800X3D':'1409','AMD Ryzen 7 9800X3D':'2613'},
    source:'https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b650m-plus/techspec/',
    cpuSource:'https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b650m-plus/helpdesk_cpu?model2Name=TUF-GAMING-B650M-PLUS'},
  {id:'prime-b760m-a-d4',name:'ASUS PRIME B760M-A D4',socket:'LGA1700',ddr:'DDR4',maxGB:128,slots:4,format:'Micro-ATX',cpus:lga1700,
    source:'https://www.asus.com/motherboards-components/motherboards/prime/prime-b760m-a-d4/techspec/',
    cpuSource:'https://www.asus.com/motherboards-components/motherboards/prime/prime-b760m-a-d4/helpdesk_qvl_cpu?model2Name=PRIME-B760M-A-D4'},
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
export type ReusedPart='board'|'gpu'
export type Build = PC & {
  accessories: Accessories
  boardId: string; kitId: string; caseFormat: Format|''; caseLimit: number; gpuLength: number
  psuWatts: number; requiredWatts: number; psu8pin: number|null; gpu8pin: number|null
  reused?: ReusedPart[]
}
export const emptyBuild: Build = {accessories:emptyAccessories,cpu:'',gpu:'',ram:0,drive:'',boardId:'',kitId:'',caseFormat:'',caseLimit:0,gpuLength:0,psuWatts:0,requiredWatts:0,psu8pin:null,gpu8pin:null}
const manualBoards: Board[] = (['DDR3','DDR4','DDR5'] as DDR[]).map(ddr=>({
  id:'manual-'+ddr,name:ddr,socket:'',ddr,maxGB:0,slots:0,format:'Micro-ATX',cpus:[],source:'',pending:true,
}))
export function compatibleBoards(cpu:PC['cpu'],existingBoardId='') {
  if(!cpu || !Object.hasOwn(CPUs,cpu) || cpuInfo(cpu).kind!=='desktop') return []
  const listed = boards.filter(board=>board.cpus.includes(cpu))
  if(!listed.length) return manualBoards
  const currentManual=manualBoards.find(board=>board.id===existingBoardId)
  return currentManual&&listed.some(board=>board.ddr===currentManual.ddr)?[...listed,currentManual]:listed
}
export const boardById = (id: string) => boards.find(board=>board.id===id) ?? manualBoards.find(board=>board.id===id)
export function availableKits(cpu:PC['cpu'], boardId:string) {
  const known=boardById(boardId)
  const choices = !cpu&&known?[known]:compatibleBoards(cpu,boardId)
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
  const validBoard = next.cpu?compatibleBoards(next.cpu,next.boardId).find(board=>board.id===next.boardId):boardById(next.boardId)
  next.boardId = validBoard?.id ?? ''
  const kits = availableKits(next.cpu,next.boardId)
  const selected = kits.find(kit=>kit.id===next.kitId)
  if (next.kitId || next.boardId) {
    next.kitId = selected?.id ?? ''
    next.ram = selected?.capacity ?? 0
  }
  const reused=Array.isArray(next.reused)?next.reused.filter(part=>part==='board'?Boolean(next.boardId):part==='gpu'&&Boolean(next.gpu)):[]
  next.reused=[...new Set(reused)]
  return next
}
export function updatePlatform(build:Build, update: Partial<Build>): Build {
  const reused=build.reused?.filter(part=>part==='board'?update.boardId===undefined||update.boardId===build.boardId:
    update.gpu===undefined||update.gpu===build.gpu)
  const next = normalizeBuild({...build,reused,...update})
  if (update.cpu!==undefined && update.cpu!==build.cpu && !next.kitId) next.ram = 0
  return next
}
export const buildReady = (build:Build) => Boolean(build.boardId && build.kitId && build.cpu && build.gpu && build.ram)

export function affectedBuildParts(current:Build,next:Build) {
  return [
    ...(current.cpu&&!next.cpu?['cpu' as const]:[]),
    ...(current.boardId&&!next.boardId?['board' as const]:[]),
    ...(current.kitId&&!next.kitId?['ram' as const]:[]),
    ...(current.gpu!==next.gpu&&(current.gpuLength||current.requiredWatts||current.gpu8pin!==null)?['gpu-details' as const]:[]),
  ]
}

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
