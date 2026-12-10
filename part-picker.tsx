import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ChevronDown, CircleHelp, Search, X } from 'lucide-react'
import type { Translate } from './ui'
import { nameMatches } from './hardware-catalog'

export function PartPicker({t,label,icon,placeholder,options,value,onChange,keywords}: {
  t: Translate; label: string; icon: ReactNode; placeholder: string
  options: string[]; value: string; onChange: (value: string) => void; keywords?: (option:string)=>string
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const found = expanded ? options.filter(option=>nameMatches(option+(keywords ? " "+keywords(option) : ""),query)) : []
  const matches = found.slice(0,50)
  const activeOption = active >= 0 && active < matches.length ? id + '-option-' + active : undefined
  useEffect(()=>{
    if(active >= 0) list.current?.children.item(active)?.scrollIntoView({block:'nearest'})
  },[active])

  function close() { setExpanded(false); setQuery(''); setActive(-1) }
  function select(option: string) { onChange(option); close() }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    switch(event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault()
        setExpanded(true)
        if(!matches.length) return
        if(event.key==='ArrowDown') setActive(index=>index < matches.length - 1 ? index + 1 : 0)
        else setActive(index=>index > 0 ? index - 1 : matches.length - 1)
        break
      }
      case 'Enter':
        if(!expanded) return
        event.preventDefault()
        if(matches[active]) select(matches[active])
        else if(matches.length===1) select(matches[0])
        break
      case 'Escape':
        if(expanded) { event.preventDefault(); close() }
        break
    }
  }

  return <div className="field part-picker">
    <label htmlFor={id}>{icon}{label}</label>
    <div className="part-picker-input">
      <Search size={15} aria-hidden="true"/>
      <input id={id} ref={input} role="combobox" type="text" autoComplete="off" spellCheck={false}
        aria-expanded={expanded} aria-controls={id+'-list'} aria-autocomplete="list"
        aria-activedescendant={expanded?activeOption:undefined}
        placeholder={value || placeholder} value={expanded?query:value}
        onFocus={()=>setExpanded(true)} onClick={()=>setExpanded(true)} onBlur={close}
        onChange={event=>{setExpanded(true);setQuery(event.target.value);setActive(-1)}} onKeyDown={handleKey}/>
      {value&&<button type="button" aria-label={t('Limpar ','Clear ')+label}
        onPointerDown={event=>event.preventDefault()}
        onClick={()=>{onChange('');setQuery('');setActive(-1);setExpanded(true);input.current?.focus()}}><X size={15}/></button>}
    </div>
    <div className="part-menu" hidden={!expanded}>
      <ul id={id+'-list'} role="listbox" aria-label={label} ref={list}>
        {matches.map((option,index)=><li key={option} id={id+'-option-'+index} role="option" aria-selected={option===value}
          className={index===active?'highlighted':''} onMouseDown={event=>event.preventDefault()}
          onClick={()=>select(option)}>{option}</li>)}
      </ul>
      {found.length>matches.length&&<p role="status">{found.length} {t('modelos encontrados. Digite o modelo para reduzir a lista.','models found. Type the model to narrow the list.')}</p>}
      {!matches.length&&<p role="status">{t('Nenhuma peça encontrada. Tente parte do nome ou do número.','No parts found. Try part of the name or model number.')}</p>}
    </div>
  </div>
}

export function HardwareHelp({t}: {t:Translate}) {
  return <details className="quick-details hardware-help">
    <summary><CircleHelp size={16}/><span>{t('Como descubro minhas peças?','How do I find my PC parts?')}</span><ChevronDown size={16}/></summary>
    <p>{t('No Windows, pressione Ctrl + Shift + Esc para abrir o Gerenciador de Tarefas. Na aba Desempenho, confira CPU (processador), GPU (placa de vídeo), Memória (RAM) e Disco (SSD ou HDD).','On Windows, press Ctrl + Shift + Esc to open Task Manager. On the Performance tab, check CPU (processor), GPU (graphics card), Memory (RAM), and Disk (SSD or HDD).')}</p>
  </details>
}
