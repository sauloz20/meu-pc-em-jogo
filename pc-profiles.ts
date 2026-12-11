import { completePC } from './engine.ts'
import { normalizePC, read } from './session.ts'
import { boardById } from './platform.ts'
import type { PC } from './data.ts'

export type PCProfile = {id:string;name:string;pc:PC;boardId:string}
export const pcProfilesKey='mpj-test-profiles'
export const activeProfileKey='mpj-active-test-profile'

export function readPCProfiles():PCProfile[] {
  const stored=read<unknown>(pcProfilesKey,[])
  if(!Array.isArray(stored)) return []
  return stored.flatMap(entry=>{
    if(!entry||typeof entry.id!=='string'||typeof entry.name!=='string'||!entry.name.trim()) return []
    const pc=normalizePC(entry.pc)
    if(!completePC(pc)) return []
    const board=typeof entry.boardId==='string'?boardById(entry.boardId):undefined
    return [{id:entry.id,name:entry.name.trim().slice(0,50),pc,boardId:board&&!board.pending?board.id:''}]
  })
}

export function samePC(a:PC,b:PC) {
  return a.cpu===b.cpu&&a.gpu===b.gpu&&a.ram===b.ram&&a.drive===b.drive
}
