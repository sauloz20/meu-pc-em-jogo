import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ChevronDown, CircleHelp, Search, X } from 'lucide-react'
import type { Translate } from './ui'
import { nameMatches, searchableName } from './hardware-catalog'

export function PartPicker({t,label,icon,placeholder,options,value,onChange,keywords,badge,help,id:fieldId,error,gamePicker=false}: {
  t: Translate; label: string; icon: ReactNode; placeholder: string
  options: string[]; value: string; onChange: (value: string) => void; keywords?: (option:string)=>string
  badge?: (option:string)=>string; help?: string; id?: string; error?: string; gamePicker?: boolean
}) {
  const generatedId = useId()
  const id = fieldId ?? generatedId
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const found = expanded ? options.filter(option=>nameMatches(option+(keywords ? " "+keywords(option) : ""),query)) : []
  const normalizedQuery = searchableName(query)
  const exact = normalizedQuery && found.find(option=>searchableName(option)===normalizedQuery)
  if(exact) found.unshift(...found.splice(found.indexOf(exact),1))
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
        if(!expanded) {setActive(event.key==='ArrowDown'?0:Math.min(50,options.length)-1);break}
        if(!matches.length) return
        if(event.key==='ArrowDown') setActive(index=>index < matches.length - 1 ? index + 1 : 0)
        else setActive(index=>index > 0 ? index - 1 : matches.length - 1)
        break
      }
      case 'Enter':
        if(!expanded) return
        event.preventDefault()
        if(matches[active]) select(matches[active])
        else if(exact) select(exact)
        else if(matches.length===1) select(matches[0])
        break
      case 'Escape':
        if(expanded) { event.preventDefault(); close() }
        break
    }
  }

  return <div className="field part-picker">
    <div className="field-caption"><label htmlFor={id}>{icon}{label}</label>{help&&<FieldHelp t={t} label={label} text={help}/>}</div>
    <div className="part-picker-input">
      <Search size={15} aria-hidden="true"/>
      <input id={id} ref={input} role="combobox" type="text" autoComplete="off" spellCheck={false}
        aria-expanded={expanded} aria-controls={id+'-list'} aria-autocomplete="list" aria-invalid={error?true:undefined} aria-describedby={error}
        aria-activedescendant={expanded?activeOption:undefined}
        placeholder={expanded?placeholder:value || placeholder} value={expanded?query:value}
        onFocus={()=>setExpanded(true)} onClick={()=>setExpanded(true)} onBlur={close}
        onChange={event=>{setExpanded(true);setQuery(event.target.value);setActive(-1)}} onKeyDown={handleKey}/>
      {!gamePicker&&value&&<button type="button" aria-label={t('Limpar ','Clear ')+label}
        onPointerDown={event=>event.preventDefault()}
        onClick={()=>{onChange('');setQuery('');setActive(-1);setExpanded(true);input.current?.focus()}}><X size={15}/></button>}
    </div>
    <div className="part-menu" hidden={!expanded}>
      <ul id={id+'-list'} role="listbox" aria-label={label} ref={list}>
        {matches.map((option,index)=>{
          const label = badge?.(option)
          return <li key={option} id={id+'-option-'+index} role="option" aria-selected={option===value}
            className={index===active?'highlighted':''} onMouseDown={event=>event.preventDefault()}
            onClick={()=>select(option)}><span>{option}</span>{label&&<small className="part-kind">{label}</small>}</li>
        })}
      </ul>
      {found.length>matches.length&&<p role="status">{found.length} {t('modelos encontrados. Digite o modelo para reduzir a lista.','models found. Type the model to narrow the list.')}</p>}
      {!matches.length&&<p role="status">{gamePicker?t('Nenhum jogo encontrado. Tente parte do nome.','No games found. Try part of the name.'):t('Nenhuma peça encontrada. Tente parte do nome ou do número.','No parts found. Try part of the name or model number.')}</p>}
    </div>
  </div>
}

export function FieldHelp({t,label,text}: {t:Translate;label:string;text:string}) {
  return <details className="field-help">
    <summary aria-label={t('Como descubro','How do I find')+' · '+label}><CircleHelp size={14}/> {t('Como descubro?','Where do I find it?')}<ChevronDown size={12}/></summary>
    <p>{text}</p>
  </details>
}
