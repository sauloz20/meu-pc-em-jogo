import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ClipboardList, Cpu, Fan, HardDrive, Layers3, ListChecks, MemoryStick, Plus, Search, Server, Wrench, Zap } from 'lucide-react'
import { GPUs, type GPU } from './data'
import { cpuInfo, gpuInfo, nameMatches } from './hardware-catalog'
import { availableKits, boardById, checkBuild, compatibleBoards, desktopCPUs, updatePlatform, type Accessories, type Build } from './platform'
import { Select, type Translate } from './ui'
import { useEntrance } from './entrance'

const steps = [
  {id:'cpu',title:['Processador','Processor'],icon:Cpu},
  {id:'board',title:['Placa-mãe','Motherboard'],icon:Server},
  {id:'ram',title:['Memória RAM','Memory'],icon:MemoryStick},
  {id:'gpu',title:['Placa de vídeo','Graphics card'],icon:Layers3},
  {id:'drive',title:['Armazenamento','Storage'],icon:HardDrive},
  {id:'cooler',title:['Cooler','Cooler'],icon:Fan},
  {id:'psu',title:['Fonte','Power supply'],icon:Zap},
  {id:'case',title:['Gabinete','Case'],icon:Server},
  {id:'fans',title:['Ventoinhas','Fans'],icon:Fan},
  {id:'extras',title:['Extras','Extras'],icon:Wrench},
  {id:'review',title:['Revisão','Review'],icon:ClipboardList},
] as const
const core = 5
const review = steps.length-1
const gpus = Object.keys(GPUs).filter(name=>gpuInfo(name).kind==='desktop').sort()
type CatalogCard = {id:string;title:string;meta:string;tag?:string;source?:string;family?:string;choose:()=>void}
const labels = (step:typeof steps[number],t:Translate) => t(step.title[0],step.title[1])

function NumberField({label,value,min=0,max,onChange}: {label:string;value:number|null;min?:number;max:number;onChange:(value:number|null)=>void}) {
  return <label className="plain-field">{label}<input type="number" min={min} max={max} step={1} value={value??''}
    onChange={event=>{
      const value=event.target.value
      onChange(value===''?null:Math.max(min,Math.min(max,Math.trunc(Number(value)))))
    }}/></label>
}

function ModelField({label,value,example,onChange}: {label:string;value:string;example:string;onChange:(value:string)=>void}) {
  return <label className="plain-field">{label}<input maxLength={100} value={value} placeholder={example} onChange={event=>onChange(event.target.value)}/></label>
}

function ComponentCatalog({t,cards,selected,step}: {t:Translate;cards:CatalogCard[];selected:string;step:typeof steps[number]}) {
  const [query,setQuery]=useState('')
  const [brand,setBrand]=useState('')
  const [limit,setLimit]=useState(24)
  const Icon=step.icon
  const brands=[...new Set(cards.map(card=>card.family).filter(Boolean))]
  const shown=cards.filter(card=>
    (!brand || card.family===brand) && nameMatches(card.title+' '+card.meta+' '+(card.tag??''),query))
  return <>
    <label className="wizard-search"><Search size={18}/><input type="search"
      aria-label={t('Buscar nesta etapa','Search in this step')} placeholder={t('Buscar por nome ou modelo','Search by name or model')} value={query}
      onChange={event=>{setQuery(event.target.value);setLimit(24)}}/></label>
    {brands.length>1&&<div className="filter-list wizard-filters" role="group" aria-label={t('Filtrar por marca','Filter by brand')}>
      <button type="button" aria-pressed={!brand} onClick={()=>{setBrand('');setLimit(24)}}>{t('Todas','All')}</button>
      {brands.map(name=><button type="button" key={name} aria-pressed={brand===name} onClick={()=>{setBrand(name??'');setLimit(24)}}>{name}</button>)}
    </div>}
    <div className="wizard-cards">{shown.slice(0,limit).map(card=><article key={card.id} className={'wizard-card'+(card.id===selected?' is-selected':'')}>
      <button className="wizard-card-button" type="button" aria-pressed={card.id===selected} onClick={card.choose}>
        <span className="wizard-card-icon"><Icon size={24}/></span>
        <span className="wizard-card-info">{card.tag&&<small>{card.tag}</small>}<strong>{card.title}</strong><span>{card.meta}</span></span>
        <span className="wizard-card-action">{card.id===selected?<Check size={16}/>:<Plus size={16}/>}
          {card.id===selected?t('Selecionada','Selected'):t('Selecionar','Select')}</span>
      </button>
      {card.source&&<a className="external" href={card.source} target="_blank" rel="noreferrer">{t('Ficha do fabricante','Manufacturer specs')} <ArrowUpRight size={13}/></a>}
    </article>)}</div>
    {shown.length>limit&&<button type="button" className="secondary catalog-more" onClick={()=>setLimit(value=>value+24)}>{t('Mostrar mais modelos','Show more models')} · {shown.length-limit}</button>}
    {!shown.length&&<p className="empty"><Search size={18}/>{t('Nenhuma peça encontrada nesta etapa.','No parts match this step.')}</p>}
  </>
}

export function BuildWizard({t,build,update,children,onExample}: {
  t:Translate;build:Build;update:(build:Build)=>void;children:ReactNode;onExample:()=>void
}) {
  const board = boardById(build.boardId)
  const ram = availableKits(build.cpu,build.boardId).find(kit=>kit.id===build.kitId)
  const checks=checkBuild(build)
  const componentNames = [
    build.cpu,board?.pending?t('Plataforma manual ','Manual platform ')+board.ddr:board?.name ?? '',ram?ram.ddr+' · '+ram.modules+' × '+ram.perModule+' GB':'',build.gpu,build.drive.toUpperCase(),
    build.accessories.cooler,build.accessories.psu || (build.psuWatts?build.psuWatts+' W':''),
    build.accessories.caseModel || build.caseFormat,build.accessories.fans?String(build.accessories.fans):'',build.accessories.extras,
  ]
  const firstMissing = componentNames.slice(0,core).findIndex(name=>!name)
  const limit = firstMissing===-1 ? review : firstMissing
  const [current,setCurrent]=useState(firstMissing===-1?review:firstMissing)
  const index = Math.min(current,limit)
  const optionalStep=index>=core&&index<review
  const step=steps[index]
  const stageAnimation=useEntrance<HTMLElement>('.wizard-section-head',index,8)
  const heading=useRef<HTMLHeadingElement>(null)
  const activeStep=useRef<HTMLButtonElement>(null)
  const sectionTitle=useId()
  const accessories = build.accessories
  const Icon=step.icon
  const set = (fields:Partial<Build>)=>update(updatePlatform(build,fields))
  const setAccessory=(fields:Partial<Accessories>)=>set({accessories:{...accessories,...fields}})
  const sockets = compatibleBoards(build.cpu)
  const socketTypes = [...new Set(sockets.filter(item=>!item.pending).map(item=>item.socket))]
  const memoryTypes = [...new Set(sockets.filter(item=>!item.pending).map(item=>item.ddr))]
  const kitList = availableKits(build.cpu,build.boardId)
  const essentialsComplete=componentNames.slice(0,core).filter(Boolean).length
  const validations = [
    [t('Plataforma e kit de memória','Platform and RAM kit'),checks.platform],
    [t('Formato da placa-mãe no gabinete','Motherboard fit in case'),checks.caseBoard],
    [t('Comprimento da GPU','Graphics card clearance'),checks.clearance],
    [t('Potência da fonte','Power supply wattage'),checks.power],
    [t('Conectores PCIe de 8 pinos','8-pin PCIe connectors'),checks.connectors],
  ] as const

  useEffect(()=>{
    activeStep.current?.scrollIntoView({block:'nearest',inline:'nearest'})
  },[index])
  function move(next:number) {
    setCurrent(next)
    requestAnimationFrame(()=>{
      heading.current?.focus({preventScroll:true})
      heading.current?.scrollIntoView({block:'start'})
    })
  }

  const selected = [build.cpu,build.boardId,build.kitId,build.gpu,build.drive][index] ?? ''
  let cards:CatalogCard[] = []
  switch(step.id) {
    case 'cpu':
      cards=desktopCPUs.map(cpu=>{
        const eligible=compatibleBoards(cpu)
        const verified=eligible.filter(item=>!item.pending)
        const memory=[...new Set(verified.map(item=>item.ddr))]
        return {id:cpu,title:cpu,family:cpuInfo(cpu).brand,tag:verified[0]?.socket,meta:memory.length?memory.join(' / '):t('Confira quais placas-mãe aceitam este processador','Check which motherboards support this processor'),choose:()=>set({cpu})}
      }).sort((a,b)=>Number(Boolean(b.tag))-Number(Boolean(a.tag)))
      break
    case 'board':
      cards=sockets.map(item=>({id:item.id,title:item.pending?t('Placa-mãe fora do catálogo','Motherboard outside the catalog'):item.name,tag:item.ddr,meta:item.pending?t('Escolha o DDR informado na ficha da sua placa. Soquete e BIOS ficam a conferir.','Choose the DDR listed in your board specs. Socket and BIOS remain unverified.'):item.socket+' · '+item.format+' · '+item.slots+' '+t('slots','slots'),source:item.source,choose:()=>set({boardId:item.id})}))
      break
    case 'ram':
      cards=kitList.map(kit=>({id:kit.id,title:kit.modules+' × '+kit.perModule+' GB',tag:kit.ddr,meta:kit.capacity+' GB '+t('no total','total'),choose:()=>set({kitId:kit.id,ram:kit.capacity})}))
      break
    case 'gpu':
      cards=gpus.map(name=>({id:name,title:name,meta:t('Placa de vídeo dedicada','Dedicated graphics card'),
        family:gpuInfo(name).brand,
        choose:()=>{if(build.gpu!==name)set({gpu:name as GPU,gpuLength:0,requiredWatts:0,gpu8pin:null})}}))
      break
    case 'drive':
      cards=[
        {id:'ssd',title:'SSD',meta:t('Use esta opção quando o jogo exigir SSD.','Choose this for games that require an SSD.'),choose:()=>set({drive:'ssd'})},
        {id:'hdd',title:'HD (HDD)',meta:t('Confira os jogos que exigem SSD na revisão.','Check which games require an SSD in the review.'),choose:()=>set({drive:'hdd'})},
      ]
      break
  }

  const advice = {
    cpu:t('Comece pelo processador. As primeiras opções têm placas-mãe cadastradas no montador.','Start with the processor. The first options have motherboards listed in the builder.'),
    board:sockets[0]?.pending?t('Nenhuma placa verificada para esta CPU. Você pode informar o DDR da sua placa para continuar.','No verified board for this CPU. Enter the DDR type from your board specs to continue.'):
      t('Mostrando placas-mãe ','Showing motherboards with ')+socketTypes.join(' / ')+t(' com memória ',' sockets and ')+memoryTypes.join(' / ')+'.',
    ram:board?t('Mostrando apenas kits ','Showing only ')+board.ddr+t(' para a placa selecionada.',' kits for the selected board.'):'',
    gpu:t('As dimensões e os conectores variam conforme o modelo. Você pode conferi-los nas etapas de fonte e gabinete.','Dimensions and connectors vary by model. You can check them in the power supply and case steps.'),
    drive:t('Escolha o tipo de disco onde vai instalar os jogos.','Choose the drive you will use to install the games.'),
    cooler:t('Informe o cooler que pretende usar. Confira se o kit de montagem atende ao soquete escolhido.','Enter the cooler you plan to use. Check that its mounting kit supports your socket.'),
    psu:t('Informe os dados da fonte e do modelo exato da placa de vídeo para comparar potência e conectores de 8 pinos.','Use your PSU and GPU model specifications to compare wattage and 8-pin connectors.'),
    case:t('Compare o formato da placa-mãe e o espaço para a placa de vídeo. Use o limite do gabinete com os acessórios que pretende instalar.','Compare motherboard format and GPU clearance. Use the case limit with your intended accessories installed.'),
    fans:t('Informe quantas ventoinhas pretende usar. Confira os pontos de fixação no gabinete.','Enter how many fans you plan to use. Check the available mounts in the case.'),
    extras:t('Anote itens adicionais, como placa Wi-Fi ou controladora.','Add items such as a Wi-Fi card or fan controller.'),
    review:t('Confira suas peças e veja o resultado da montagem nos jogos.','Review your parts and see how the build matches your games.'),
  }[step.id]

  return <div className="build-wizard" id="build-editor">
    <div className="wizard-progress-top">
      <p>{optionalStep?t('Detalhes opcionais','Optional details'):t('Peças principais','Main parts')} <strong>{optionalStep?(index-core+1)+'/'+(review-core):essentialsComplete+'/'+core}</strong></p>
      {essentialsComplete===core&&index<review&&<button type="button" className="text-button" onClick={()=>move(review)}>{t('Ir para a revisão','Go to review')}<ArrowRight size={15}/></button>}
    </div>
    <ol className="wizard-steps" aria-label={t('Etapas da montagem','Build steps')}>
      {steps.map((entry,n)=>{
        if(optionalStep ? n<core : n>=core&&n<review) return null
        if(n===review&&essentialsComplete<core) return null
        const StepIcon=entry.icon;return <li key={entry.id}>
        <button type="button" ref={n===index?activeStep:undefined} disabled={n>limit} aria-current={n===index?'step':undefined} onClick={()=>move(n)}>
          {componentNames[n]?<Check size={15}/>:<StepIcon size={15}/>} {labels(entry,t)}
        </button></li>})}
    </ol>
    <div className="wizard-layout">
      <section ref={stageAnimation} className="wizard-main" aria-labelledby={sectionTitle}>
        <header className="wizard-section-head">
          <span className="wizard-title-icon"><Icon size={22}/></span>
          <div><h2 id={sectionTitle} ref={heading} tabIndex={-1}>{labels(step,t)}</h2><p>{advice}</p></div>
        </header>
        <details className="quick-details wizard-mobile-summary">
          <summary><ListChecks size={16}/><span>{t('Minhas peças','My parts')} · {essentialsComplete}/{core}</span></summary>
          <ul>{componentNames.slice(0,core).map((name,position)=><li key={steps[position].id}><span>{labels(steps[position],t)}</span><strong>{name||t('A selecionar','Not selected')}</strong></li>)}</ul>
        </details>
        {index<core&&<ComponentCatalog key={step.id} t={t} cards={cards} selected={selected} step={step}/>}
        {step.id==='board'&&board&&<p className="subtle wizard-notice">{t('Antes de comprar, confira a versão de BIOS exigida pelo processador.','Before buying, check the BIOS version required by the processor.')}</p>}
        {step.id==='cooler'&&<div className="panel wizard-fields"><ModelField label={t('Modelo do cooler','Cooler model')} example={t('Ex.: cooler que acompanha o processador','E.g. cooler included with processor')} value={accessories.cooler} onChange={cooler=>setAccessory({cooler})}/></div>}
        {step.id==='psu'&&<div className="panel wizard-fields">
          <ModelField label={t('Modelo da fonte','Power supply model')} example={t('Marca e modelo','Brand and model')} value={accessories.psu} onChange={psu=>setAccessory({psu})}/>
          <div className="pair">
            <NumberField label={t('Potência da fonte (W)','PSU wattage (W)')} value={build.psuWatts||null} max={4000} onChange={value=>set({psuWatts:value??0})}/>
            <NumberField label={t('Potência recomendada pelo fabricante da GPU (W)','GPU maker’s recommended wattage (W)')} value={build.requiredWatts||null} max={4000} onChange={value=>set({requiredWatts:value??0})}/>
            <NumberField label={t('Conectores de 8 pinos da fonte','PSU 8-pin connectors')} value={build.psu8pin} max={12} onChange={psu8pin=>set({psu8pin})}/>
            <NumberField label={t('Conectores de 8 pinos da GPU','GPU 8-pin connectors')} value={build.gpu8pin} max={12} onChange={gpu8pin=>set({gpu8pin})}/>
          </div>
          <p className="subtle">{t('Para 12V-2x6 ou outros conectores, confira as fichas da fonte e da GPU.','For 12V-2x6 or other connectors, check the PSU and GPU specifications.')}</p>
        </div>}
        {step.id==='case'&&<div className="panel wizard-fields">
          <ModelField label={t('Modelo do gabinete','Case model')} example={t('Marca e modelo','Brand and model')} value={accessories.caseModel} onChange={caseModel=>setAccessory({caseModel})}/>
          <Select label={t('Maior formato de placa-mãe suportado','Largest supported motherboard format')} value={build.caseFormat} onChange={caseFormat=>set({caseFormat:caseFormat as Build['caseFormat']})}>
            <option value="">{t('Não informado','Not provided')}</option>{['Mini-ITX','Micro-ATX','ATX'].map(format=><option key={format}>{format}</option>)}
          </Select>
          <div className="pair">
            <NumberField label={t('Limite para a GPU no gabinete (mm)','Case GPU clearance (mm)')} value={build.caseLimit||null} max={999} onChange={value=>set({caseLimit:value??0})}/>
            <NumberField label={t('Comprimento da GPU (mm)','GPU length (mm)')} value={build.gpuLength||null} max={999} onChange={value=>set({gpuLength:value??0})}/>
          </div>
        </div>}
        {step.id==='fans'&&<div className="panel wizard-fields"><NumberField label={t('Quantidade de ventoinhas','Number of fans')} value={accessories.fans||null} max={20} onChange={value=>setAccessory({fans:value??0})}/></div>}
        {step.id==='extras'&&<div className="panel wizard-fields"><ModelField label={t('Itens adicionais','Additional items')} example={t('Ex.: placa Wi-Fi','E.g. Wi-Fi card')} value={accessories.extras} onChange={extras=>setAccessory({extras})}/></div>}
        {(step.id==='psu'||step.id==='case'||step.id==='review')&&<ul className="wizard-validation compat-checks">
          {validations.filter((_,i)=>step.id==='review'||(step.id==='psu'?i>2:i===1||i===2)).map(([label,status])=><li key={label}>
            <span>{label}</span><strong className={status}>{status==='pass'?t('Atende','Matches'):status==='fail'?t('Incompatível','Mismatch'):t('A conferir','Needs details')}</strong>
          </li>)}</ul>}
        {step.id==='review'&&<><div className="wizard-extra">
          <button type="button" className="secondary" onClick={()=>move(core)}>{t('Conferir fonte, gabinete e outros detalhes','Check power supply, case and other details')} <ArrowRight size={15}/></button>
          <p className="subtle">{t('Etapa opcional para simular jogos. Confira esses componentes antes de comprar.','Optional for checking games. Check these components before buying.')}</p>
        </div>{children}</>}
      </section>
      <aside className="panel wizard-summary">
        <div className="panel-title"><span className="tile"><ListChecks size={19}/></span><h2>{t('Minhas peças','My parts')}</h2></div>
        <label className="wizard-progress">{t('Peças principais','Main components')} <strong>{essentialsComplete}/{core}</strong><progress value={essentialsComplete} max={core}/></label>
        <ol className="wizard-summary-list">{steps.slice(0,optionalStep?review:core).map((entry,n)=><li key={entry.id}>
          <button type="button" disabled={n>limit} onClick={()=>move(n)} aria-current={n===index?'step':undefined}>
            <span>{labels(entry,t)}</span><strong>{componentNames[n]||t('A selecionar','Not selected')}</strong>
          </button>
        </li>)}</ol>
        <button className="text-button" type="button" onClick={onExample}>{t('Carregar montagem de exemplo','Load an example build')}</button>
      </aside>
    </div>
    <footer className="wizard-actions">
      <p>{index<core?(selected?t('Peça selecionada.','Part selected.'):t('Escolha uma peça para avançar.','Select a part to continue.')):index===review?t('Montagem pronta para revisar.','Build ready for review.'):t('Esta etapa é opcional.','This step is optional.')}</p>
      <div><button className="secondary" type="button" disabled={!index} onClick={()=>move(index===review?core-1:index-1)}><ArrowLeft size={16}/>{t('Voltar','Back')}</button>
        {index<review&&<button className="primary" type="button" disabled={index<core&&!selected} onClick={()=>move(index===core-1?review:index+1)}>
          {index===core-1?t('Revisar montagem','Review build'):index>=core&&!componentNames[index]?t('Pular etapa','Skip step'):t('Avançar','Continue')}<ArrowRight size={16}/>
        </button>}
      </div>
    </footer>
  </div>
}
