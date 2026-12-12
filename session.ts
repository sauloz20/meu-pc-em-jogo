import { CPUs, GPUs, emptyPC, games, type PC, type Target } from './data'
import { emptyAccessories, normalizeBuild, type Build, type Format } from './platform'
export type Screen = 'home' | 'test' | 'build' | 'compare'
export const ramChoices = [4,8,12,16,24,32,48,64,96,128]
export const resolutions = [720,1080,1440,2160]
export const frameRates = [30,60,90,120,144,165,240]
export const defaultTarget: Target = {resolution:1080,quality:2,fps:60}
export const defaultGame = games.find(game=>game.id==='forza-horizon-6') ?? games[0]
export const steamRanking = 'https://store.steampowered.com/charts/mostplayed'

export function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback } catch { return fallback }
}
export function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage can be blocked. */ }
}
export function normalizePC(pc: Partial<PC> | null): PC {
  return {
    cpu: pc?.cpu && Object.hasOwn(CPUs,pc.cpu) ? pc.cpu : '',
    gpu: pc?.gpu && Object.hasOwn(GPUs,pc.gpu) ? pc.gpu : '',
    ram: pc?.ram && ramChoices.includes(pc.ram) ? pc.ram : 0,
    drive: pc?.drive === 'ssd' || pc?.drive === 'hdd' ? pc.drive : '',
  }
}
export function restorePC(screen:'check'|'build') {
  return normalizePC(read('mpj-pc-'+screen,emptyPC))
}
export function cleanBuild(value:Partial<Build>) {
  const positive = (number:unknown) => typeof number==='number'&&Number.isFinite(number)&&number>0 ? number : 0
  const cables = (number:unknown) => typeof number==='number'&&Number.isInteger(number)&&number>=0 ? number : null
  const accessories = value.accessories ?? emptyAccessories
  const model = (text:unknown) => typeof text==='string'?text.trim().slice(0,100):''
  return normalizeBuild({...normalizePC(value),
    accessories:{cooler:model(accessories.cooler),psu:model(accessories.psu),caseModel:model(accessories.caseModel),fans:Math.min(20,cables(accessories.fans)??0),extras:model(accessories.extras)},
    boardId:typeof value.boardId==='string'?value.boardId:'',
    kitId:typeof value.kitId==='string'?value.kitId:'',
    caseFormat:['ATX','Micro-ATX','Mini-ITX'].includes(value.caseFormat ?? '') ? value.caseFormat as Format:'',
    caseLimit:positive(value.caseLimit),gpuLength:positive(value.gpuLength),
    psuWatts:positive(value.psuWatts),requiredWatts:positive(value.requiredWatts),
    psu8pin:cables(value.psu8pin),gpu8pin:cables(value.gpu8pin),
    reused:value.reused,
  })
}
export function getRoute() {
  const url = new URL(location.href)
  const id = url.hash.slice(1)
  const game = games.find(item=>item.id===(id==='build' ? url.searchParams.get('game') : id))
  const screen: Screen = id==='compare' ? 'compare' : id==='build' ? 'build' : game || id==='test' || id==='simulator' || id==='result' ? 'test' : 'home'
  const resolution = Number(url.searchParams.get('res'))
  const fps = Number(url.searchParams.get('fps'))
  const q = url.searchParams.get('quality')
  const quality = q===null ? defaultTarget.quality : Number(q)
  const target = {
    resolution: resolutions.includes(resolution) ? resolution : defaultTarget.resolution,
    fps: frameRates.includes(fps) ? fps : defaultTarget.fps,
    quality: [0,1,2,3].includes(quality) ? quality : defaultTarget.quality,
  }
  const shared = url.searchParams.has('cpu') || url.searchParams.has('gpu') || url.searchParams.has('ram')
    ? normalizePC({cpu:url.searchParams.get('cpu') as PC['cpu'],gpu:url.searchParams.get('gpu') as PC['gpu'],ram:Number(url.searchParams.get('ram')),drive:url.searchParams.get('drive') as PC['drive']})
    : undefined
  const sharedBuild = shared && screen==='build'?cleanBuild({...shared,
    boardId:url.searchParams.get('board') ?? '',kitId:url.searchParams.get('kit') ?? '',
    accessories:{cooler:url.searchParams.get('cooler')??'',psu:url.searchParams.get('psuModel')??'',caseModel:url.searchParams.get('caseModel')??'',fans:Number(url.searchParams.get('fans')),extras:url.searchParams.get('extras')??''},
    caseFormat:(url.searchParams.get('format') ?? '') as Build['caseFormat'],
    caseLimit:Number(url.searchParams.get('clearance')),gpuLength:Number(url.searchParams.get('length')),
    psuWatts:Number(url.searchParams.get('psu')),requiredWatts:Number(url.searchParams.get('draw')),
    psu8pin:url.searchParams.has('pci')?Number(url.searchParams.get('pci')):null,
    gpu8pin:url.searchParams.has('gpuPci')?Number(url.searchParams.get('gpuPci')):null,
    reused:([...(url.searchParams.get('reused')??'').split(',')]).filter(part=>part==='board'||part==='gpu'),
  }):undefined
  return { screen, game, target, shared, sharedBuild }
}
export function createShareLink(screen:'test'|'build', gameId:string, target:Target, pc:PC|Build) {
  const url = new URL(location.pathname,location.origin)
  url.hash = screen==='build' ? 'build' : gameId
  const params = new URLSearchParams({res:String(target.resolution),quality:String(target.quality),fps:String(target.fps),cpu:pc.cpu,gpu:pc.gpu,ram:String(pc.ram),drive:pc.drive})
  if(screen==='build'&&'boardId' in pc) {
    params.set('game',gameId)
    const details={board:pc.boardId,kit:pc.kitId,format:pc.caseFormat,clearance:pc.caseLimit||'',length:pc.gpuLength||'',psu:pc.psuWatts||'',draw:pc.requiredWatts||'',pci:pc.psu8pin,gpuPci:pc.gpu8pin,cooler:pc.accessories.cooler,psuModel:pc.accessories.psu,caseModel:pc.accessories.caseModel,fans:pc.accessories.fans||'',extras:pc.accessories.extras,reused:pc.reused?.join(',')??''}
    for(const [key,value] of Object.entries(details)) if(value!==''&&value!==null) params.set(key,String(value))
  }
  url.search=params.toString()
  return url.toString()
}
