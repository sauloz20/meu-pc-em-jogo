import type { ReactNode } from 'react'
import { ChevronDown, Cpu, HardDrive, Heart, Layers3, MemoryStick, Search, SlidersHorizontal } from 'lucide-react'
import { CPUs, GPUs, type CPU, type Game, type GPU, type PC, type Target } from './data'
import { type CatalogStatus, type Part } from './engine'
import { frameRates, ramChoices, resolutions } from './session'
import { PartPicker } from './part-picker'
import { gpuInfo } from './hardware-catalog'

export type Translate = (pt: string, en: string) => string
export const qualities = (t:Translate) => [t('Baixo','Low'),t('Médio','Medium'),t('Alto','High'),'Ultra']
export const resolutionText = (resolution:number) => resolution===2160?'4K':resolution+'p'
export const targetLabel = (t:Translate, target:Target) => resolutionText(target.resolution)+' · '+qualities(t)[target.quality]+' · '+target.fps+' FPS'
export const storageLabel = (size:number|null) => size===null?'—':size<1?Math.round(size*1000)+' MB':size+' GB'
export const memoryLabel = (size:number|null) => size===null?'—':size<1?Math.round(size*1024)+' MB':size+' GB'
export const partLabels = (t:Translate):Record<Part,string> => ({cpu:t('Processador','Processor'),gpu:t('Placa de vídeo','Graphics card'),ram:'RAM',drive:t('Armazenamento','Storage')})

export function statusLabels(t:Translate):Record<CatalogStatus,string> {
  return {
    incomplete:t('Informe as peças','Add your parts'), aligned:t('Atende ao perfil da meta','Meets target profile'),
    recommended:t('Atende ao recomendado','Meets recommended specs'), minimum:t('Atende ao mínimo','Meets minimum specs'),
    below:t('Abaixo do mínimo','Below minimum'), unknown:t('Faltam dados','Not enough data'),
  }
}

export function Select({label,children,value,onChange,icon,disabled}: {label:string;children:ReactNode;value:string|number;onChange:(value:string)=>void;icon?:ReactNode;disabled?:boolean}) {
  return <label className="field"><span>{icon}{label}</span><div><select value={value} disabled={disabled} onChange={event=>onChange(event.target.value)}>{children}</select><ChevronDown size={15}/></div></label>
}

const cpuOptions = Object.keys(CPUs).sort()
const gpuOptions = Object.keys(GPUs).sort()

export function PartsFields({t,pc,onChange}: {t:Translate;pc:PC;onChange:(pc:PC)=>void}) {
  return <div className="parts-fields">
    <PartPicker t={t} icon={<Cpu size={15}/>} label={t('Processador','Processor')} options={cpuOptions}
      placeholder={t('Ex.: Ryzen 5 5500','E.g. Ryzen 5 5500')} value={pc.cpu} onChange={cpu=>onChange({...pc,cpu:cpu as CPU|''})}/>
    <PartPicker t={t} icon={<Layers3 size={15}/>} label={t('Placa de vídeo','Graphics card')} options={gpuOptions} keywords={option=>gpuInfo(option).brand}
      placeholder={t('Ex.: GTX 1660 Super','E.g. GTX 1660 Super')} value={pc.gpu} onChange={gpu=>onChange({...pc,gpu:gpu as GPU|''})}/>
    <div className="pair">
      <Select icon={<MemoryStick size={15}/>} label={t('Memória RAM','RAM')} value={pc.ram} onChange={ram=>onChange({...pc,ram:Number(ram)})}>
        <option value={0}>{t('Selecione','Select')}</option>{ramChoices.map(ram=><option key={ram} value={ram}>{ram} GB</option>)}
      </Select>
      <Select icon={<HardDrive size={15}/>} label={t('Disco','Drive')} value={pc.drive} onChange={drive=>onChange({...pc,drive:drive as PC['drive']})}>
        <option value="">{t('Opcional','Optional')}</option><option value="ssd">SSD</option><option value="hdd">HDD</option>
      </Select>
    </div>
  </div>
}


export function TargetFields({t,target,onChange}: {t:Translate;target:Target;onChange:(target:Target)=>void}) {
  return <div className="triple">
    <Select label={t('Resolução','Resolution')} value={target.resolution} onChange={resolution=>onChange({...target,resolution:Number(resolution)})}>{resolutions.map(item=><option key={item} value={item}>{resolutionText(item)}</option>)}</Select>
    <Select label={t('Qualidade','Quality')} value={target.quality} onChange={quality=>onChange({...target,quality:Number(quality)})}>{qualities(t).map((label,index)=><option key={label} value={index}>{label}</option>)}</Select>
    <Select label={t('FPS alvo','Target FPS')} value={target.fps} onChange={fps=>onChange({...target,fps:Number(fps)})}>{frameRates.map(item=><option key={item}>{item}</option>)}</Select>
  </div>
}

export function TargetOptions({t,target,onChange}: {t:Translate;target:Target;onChange:(target:Target)=>void}) {
  return <details className="quick-details target-options">
    <summary><SlidersHorizontal size={16}/><span>{t('Personalizar como quero jogar','Customize how I want to play')}</span><small>{targetLabel(t,target)}</small><ChevronDown size={16}/></summary>
    <div className="target-options-body"><TargetFields t={t} target={target} onChange={onChange}/>
      <p className="subtle">{t('FPS são os quadros por segundo. Um número maior deixa o movimento mais fluido e pode exigir mais do PC.','FPS means frames per second. A higher number makes motion smoother and can be more demanding.')}</p>
    </div>
  </details>
}


export function GameCover({game}: {game:Game}) {
  return <div className="game-cover"><img src={game.image} alt="" loading="lazy" onError={event=>{event.currentTarget.hidden=true}}/></div>
}
export function Favorite({t,name,active,toggle}: {t:Translate;name:string;active:boolean;toggle:()=>void}) {
  return <button type="button" className="icon-button favorite" aria-pressed={active} aria-label={t('Favoritar ','Favorite ')+name} onClick={toggle}><Heart size={17} fill={active?'currentColor':'none'}/></button>
}
export type CatalogFilter = 'all' | 'steam' | 'free' | 'favorites'
export function CatalogControls({t,query,setQuery,filter,setFilter,children}: {t:Translate;query:string;setQuery:(query:string)=>void;filter:CatalogFilter;setFilter:(filter:CatalogFilter)=>void;children?:ReactNode}) {
  const filters:Record<CatalogFilter,string>={all:t('Todos','All'),steam:t('Mais jogados','Most played'),free:t('Gratuitos','Free to play'),favorites:t('Favoritos','Favorites')}
  return <div className="catalog-controls">
    <div className="filter-list" role="group" aria-label={t('Filtrar jogos','Filter games')}>{Object.entries(filters).map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id as CatalogFilter)}>{label}</button>)}</div>
    <div className="catalog-tools"><label className="input-search"><Search size={17}/><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={t('Buscar jogo','Search games')} aria-label={t('Buscar jogo','Search games')}/></label>{children}</div>
  </div>
}
