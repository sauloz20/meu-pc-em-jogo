import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'

export function useEntrance<T extends HTMLElement>(selector:string, revision:string|number|null, distance=9) {
  const ref = useRef<T>(null)

  useLayoutEffect(()=>{
    const scope=ref.current
    if(!scope || revision===null) return
    const motion=gsap.matchMedia()
    motion.add('(prefers-reduced-motion: no-preference)',()=>{
      const elements=scope.querySelectorAll(selector)
      if(!elements.length) return
      gsap.fromTo(elements,{opacity:.76,y:distance},{
        opacity:1,y:0,duration:.32,stagger:.045,ease:'power3.out',clearProps:'opacity,transform',
      })
    },scope)
    return ()=>motion.revert()
  },[selector,revision,distance])

  return ref
}
