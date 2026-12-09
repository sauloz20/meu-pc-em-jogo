import type { ReactNode } from 'react'
import { ChevronDown, Cpu, HardDrive, Heart, Layers3, MemoryStick, Search } from 'lucide-react'
import { CPUs, GPUs, type CPU, type Game, type GPU, type PC, type Target } from './data'
import { type CatalogStatus, type Part } from './engine'
import { frameRates, ramChoices, resolutions } from './session'

export type Translate = (pt: string, en: string) => string
export const qualities = (t:Translate) => [t('Baixo','Low'),t('M�dio','Medium'),t('Alto','High'),'Ultra']
export const resolutionText = (resolution:number) => resolution===2160?'4K':resolution+'p'
export const targetLabel = (t:Translate, target:Target) => resolutionText(target.resolution)+' � '+qualities(t)[target.quality]+' � '+target.fps+' FPS'
export const storageLabel = (size:number|null) => size===null?'-':size<1?Math.round(size*1000)+' MB':size+' GB'
export const memoryLabel = (size:number|null) => size===null?'-':size<1?Math.round(size*1024)+' MB':size+' GB'
export const partLabels = (t:Translate):Record<Part,string> => ({cpu:t('Processador','Processor'),gpu:t('Placa de v�deo','Graphics card'),ram:'RAM',drive:t('Armazenamento','Storage')})

export function statusLabels(t:Translate):Record<CatalogStatus,string> {
  return {
    incomplete:t('Informe as pe�as','Add your parts'), aligned:t('Refer�ncia da meta atendida','Matches target reference'),
    recommended:t('Recomendado atendido','Meets recommended specs'), minimum:t('M�nimo atendido','Meets minimum specs'),
    below:t('Abaixo do m�nimo','Below minimum'), unknown:t('Dados insuficientes','Insufficient data'),
  }
}

export function Select({label,children,value,onChange,icon}: {label:string;children:ReactNode;value:string|number;onChange:(value:string)=>void;icon?:ReactNode}) {
  return <label className="field"><span>{icon}{label}</span><div><select value={value} onChange={event=>onChange(event.target.value)}>{children}</select><ChevronDown size={15}/></div></label>
}

export function PartsFields({t,pc,onChange}: {t:Translate;pc:PC;onChange:(pc:PC)=>void}) {
  return <div className="parts-fields">
    <Select icon={<Cpu size={15}/>} label={t('Processador','Processor')} value={pc.cpu} onChange={cpu=>onChange({...pc,cpu:cpu as CPU|''})}>
      <option value="">{t('Selecione o processador','Select a processor')}</option>{Object.keys(CPUs).sort().map(name=><option key={name}>{name}</option>)}
    </Select>
    <Select icon={<Layers3 size={15}/>} label={t('Placa de v�deo','Graphics card')} value={pc.gpu} onChange={gpu=>onChange({...pc,gpu:gpu as GPU|''})}>
      <option value="">{t('Selecione a placa de v�deo','Select a graphics card')}</option>{Object.keys(GPUs).sort().map(name=><option key={name}>{name}</option>)}
    </Select>
    <div className="pair">
      <Select icon={<MemoryStick size={15}/>} label="RAM" value={pc.ram} onChange={ram=>onChange({...pc,ram:Number(ram)})}>
        <option value={0}>-</option>{ramChoices.map(ram=><option key={ram} value={ram}>{ram} GB</option>)}
      </Select>
      <Select icon={<HardDrive size={15}/>} label={t('Disco','Drive')} value={pc.drive} onChange={drive=>onChange({...pc,drive:drive as PC['drive']})}>
        <option value="">{t('Opcional','Optional')}</option><option value="ssd">SSD</option><option value="hdd">HDD</option>
      </Select>
    </div>
  </div>
}

export function TargetFields({t,target,onChange}: {t:Translate;target:Target;onChange:(target:Target)=>void}) {
  return <div className="triple">
    <Select label={t('Resolu�ao','Resolution')} value={target.resolution} onChange={resolution=>onChange({...target,resolution:Number(resolution)})}>{resolutions.map(item=><option key={item} value={item}>{resolutionText(item)}</option>)}</Select>
    <Select label={t('Qualidade','Quality')} value={target.quality} onChange={quality=>onChange({...target,quality:Number(quality)})}>{qualities(t).map((label,index)=><option key={label} value={index}>{label}</option>)}</Select>
    <Select label={t('FPS alvo','Target FPS')} value={target.fps} onChange={fps=>onChange({...target,fps:Number(fps)})}>{frameRates.map(item=><option key={item}>{item}</option>)}</Select>
  </div>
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
