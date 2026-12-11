import { useId, type ReactNode } from 'react'
import { ChevronDown, Cpu, HardDrive, Heart, Layers3, MemoryStick, Search, SlidersHorizontal } from 'lucide-react'
import { CPUs, GPUs, type CPU, type Game, type GPU, type PC, type Target } from './data'
import { type CatalogStatus, type Part } from './engine'
import { frameRates, ramChoices, resolutions } from './session'
import { FieldHelp, PartPicker } from './part-picker'
import { cpuInfo, gpuInfo } from './hardware-catalog'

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

export function Select({label,children,value,onChange,icon,disabled,id:fieldId,help,error}: {
  label:string;children:ReactNode;value:string|number;onChange:(value:string)=>void;icon?:ReactNode;disabled?:boolean;
  id?:string;help?:ReactNode;error?:string
}) {
  const generatedId=useId()
  const id=fieldId ?? generatedId
  return <div className="field"><div className="field-caption"><label htmlFor={id}>{icon}{label}</label>{help}</div>
    <div><select id={id} value={value} disabled={disabled} aria-invalid={error?true:undefined} aria-describedby={error} onChange={event=>onChange(event.target.value)}>{children}</select><ChevronDown size={15}/></div>
  </div>
}

const cpuOptions = Object.keys(CPUs).sort()
const gpuOptions = Object.keys(GPUs).sort()

export const missingParts = (pc:PC) => (['cpu','gpu','ram'] as const).filter(part=>!pc[part])

export function PartsFields({t,pc,onChange,testForm=false,showErrors=false,only=['cpu','gpu','ram','drive']}: {
  t:Translate;pc:PC;onChange:(pc:PC)=>void;testForm?:boolean;showErrors?:boolean;only?:Part[]
}) {
  const field = (part:Part) => ({id:testForm?'test-'+part:undefined,error:showErrors&&!pc[part]&&part!=='drive'?'test-parts-error':undefined})
  const taskManager = t('No Windows, pressione Ctrl + Shift + Esc. Na aba Desempenho, ', 'On Windows, press Ctrl + Shift + Esc. In the Performance tab, ')
  const ramLabel = t('Memória RAM','RAM')
  const driveLabel = testForm?t('Disco do jogo','Game drive'):t('Disco','Drive')
  return <div className={'parts-fields'+(testForm?' test-parts':'')}>
    {only.includes('cpu')&&<PartPicker {...field('cpu')} t={t} icon={<Cpu size={15}/>} label={t('Processador','Processor')} options={cpuOptions}
      badge={option=>cpuInfo(option).kind==='mobile'?t('Notebook','Laptop'):''}
      help={testForm?taskManager+t('selecione CPU e copie o modelo exibido no topo.','select CPU and check the model shown at the top.'):undefined}
      placeholder={t('Ex.: Ryzen 5 5500','E.g. Ryzen 5 5500')} value={pc.cpu} onChange={cpu=>onChange({...pc,cpu:cpu as CPU|''})}/>}
    {only.includes('gpu')&&<PartPicker {...field('gpu')} t={t} icon={<Layers3 size={15}/>} label={t('Placa de vídeo','Graphics card')} options={gpuOptions}
      keywords={option=>gpuInfo(option).brand+' '+kind(option)}
      badge={kind}
      help={testForm?taskManager+t('selecione GPU e confira o modelo. Se houver duas GPUs, procure a dedicada (GeForce, Radeon ou Arc) usada no jogo.','select GPU and check the model. If there are two GPUs, look for the dedicated GeForce, Radeon or Arc used by the game.'):undefined}
      placeholder={t('Ex.: GTX 1660 Super','E.g. GTX 1660 Super')} value={pc.gpu} onChange={gpu=>onChange({...pc,gpu:gpu as GPU|''})}/>}
    {(only.includes('ram')||only.includes('drive'))&&<div className="pair">
      {only.includes('ram')&&<Select {...field('ram')} icon={<MemoryStick size={15}/>} label={ramLabel} value={pc.ram} onChange={ram=>onChange({...pc,ram:Number(ram)})}
        help={testForm&&<FieldHelp t={t} label={ramLabel} text={taskManager+t('selecione Memória e confira o total instalado em GB.','select Memory and check the total installed in GB.')}/>}>
        <option value={0}>{t('Selecione','Select')}</option>{ramChoices.map(ram=><option key={ram} value={ram}>{ram} GB</option>)}
      </Select>}
      {only.includes('drive')&&<Select {...field('drive')} icon={<HardDrive size={15}/>} label={driveLabel} value={pc.drive} onChange={drive=>onChange({...pc,drive:drive as PC['drive']})}
        help={testForm&&<FieldHelp t={t} label={driveLabel} text={taskManager+t('selecione o disco onde o jogo vai ser instalado e veja se aparece SSD ou HDD. Alguns jogos exigem SSD.','select the drive where the game will be installed and look for SSD or HDD. Some games require an SSD.')}/>}>
        <option value="">{t('Não sei','I don’t know')}</option><option value="ssd">SSD</option><option value="hdd">HDD</option>
      </Select>}
    </div>}
  </div>

  function kind(option:string) {
    const kind = gpuInfo(option).kind
    return kind==='mobile'?t('Notebook','Laptop'):kind==='integrated'?t('Vídeo integrado','Integrated graphics'):''
  }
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
    <summary><SlidersHorizontal size={16}/><span>{t('Alterar qualidade e FPS','Change quality and FPS')}</span><small>{targetLabel(t,target)}</small><ChevronDown size={16}/></summary>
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
export function CatalogControls({t,query,setQuery,filter,setFilter,children,steamLabel}: {t:Translate;query:string;setQuery:(query:string)=>void;filter:CatalogFilter;setFilter:(filter:CatalogFilter)=>void;children?:ReactNode;steamLabel?:string}) {
  const filters:Record<CatalogFilter,string>={all:t('Todos','All'),steam:steamLabel??t('Mais jogados','Most played'),free:t('Gratuitos','Free to play'),favorites:t('Favoritos','Favorites')}
  return <div className="catalog-controls">
    <div className="filter-list" role="group" aria-label={t('Filtrar jogos','Filter games')}>{Object.entries(filters).map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id as CatalogFilter)}>{label}</button>)}</div>
    <div className="catalog-tools"><label className="input-search"><Search size={17}/><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={t('Buscar jogo','Search games')} aria-label={t('Buscar jogo','Search games')}/></label>{children}</div>
  </div>
}
