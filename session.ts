import { CPUs, GPUs, emptyPC, games, type PC, type Target } from './data'
export type Screen = 'home' | 'test' | 'build'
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
export function getRoute() {
  const url = new URL(location.href)
  const id = url.hash.slice(1)
  const game = games.find(item=>item.id===id)
  const screen: Screen = id==='build' ? 'build' : game || id==='test' || id==='simulator' || id==='result' ? 'test' : 'home'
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
  return { screen, game, target, shared }
}
export function createShareLink(screen:'test'|'build', gameId:string, target:Target, pc:PC) {
  const url = new URL(location.pathname,location.origin)
  url.hash = screen==='build' ? 'build' : gameId
  url.search = new URLSearchParams({res:String(target.resolution),quality:String(target.quality),fps:String(target.fps),cpu:pc.cpu,gpu:pc.gpu,ram:String(pc.ram),drive:pc.drive}).toString()
  return url.toString()
}
