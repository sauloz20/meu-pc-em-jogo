import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleHelp, ClipboardList, Cpu, Fan, HardDrive, Layers3, ListChecks, MemoryStick, Plus, Search, Server, Wrench, Zap } from 'lucide-react'
import { games, GPUs, type Game, type GPU, type Target } from './data'
import { sameTarget } from './engine'
import { cpuInfo, gpuInfo, nameMatches } from './hardware-catalog'
import { affectedBuildParts, availableKits, boardById, boards, compatibleBoards, desktopCPUs, updatePlatform, type Accessories, type Build, type ReusedPart } from './platform'
import { Select, storageLabel, targetLabel, type Translate } from './ui'
import { useEntrance } from './entrance'
import { PartPicker } from './part-picker'
import { buildReview } from './build-review'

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
type CatalogCard = {id:string;title:string;meta:string;tag?:string;source?:string;family?:string;guide?:string;choose:()=>void}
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
  const [referencesOnly,setReferencesOnly]=useState(false)
  const Icon=step.icon
  const brands=[...new Set(cards.map(card=>card.family).filter(Boolean))]
  const hasReferences=cards.some(card=>card.guide)
  const shown=cards.filter(card=>
    (!referencesOnly||!hasReferences||card.guide)&&(!brand || card.family===brand) &&
    nameMatches(card.title+' '+card.meta+' '+(card.tag??''),query))
  return <>
    <label className="wizard-search"><Search size={18}/><input type="search"
      aria-label={t('Buscar nesta etapa','Search in this step')} placeholder={t('Buscar por nome ou modelo','Search by name or model')} value={query}
      onChange={event=>{setQuery(event.target.value);setLimit(24)}}/></label>
    {brands.length>1&&<div className="filter-list wizard-filters" role="group" aria-label={t('Filtrar por marca','Filter by brand')}>
      <button type="button" aria-pressed={!brand} onClick={()=>{setBrand('');setLimit(24)}}>{t('Todas','All')}</button>
      {brands.map(name=><button type="button" key={name} aria-pressed={brand===name} onClick={()=>{setBrand(name??'');setLimit(24)}}>{name}</button>)}
    </div>}
    {hasReferences&&<label className="wizard-reference-filter"><input type="checkbox" checked={referencesOnly} onChange={event=>{setReferencesOnly(event.target.checked);setBrand('');setLimit(24)}}/>
      {t('Mostrar só as opções destacadas para esta etapa','Show only highlighted options for this step')}</label>}
    <div className="wizard-cards">{shown.slice(0,limit).map(card=><article key={card.id} className={'wizard-card'+(card.id===selected?' is-selected':'')}>
      <button className="wizard-card-button" type="button" aria-pressed={card.id===selected} onClick={card.choose}>
        <span className="wizard-card-icon"><Icon size={24}/></span>
        <span className="wizard-card-info">{card.tag&&<small>{card.tag}</small>}<strong>{card.title}</strong><span>{card.meta}</span>
          {card.guide&&<span className="wizard-card-guide">{card.guide}</span>}</span>
        <span className="wizard-card-action">{card.id===selected?<Check size={16}/>:<Plus size={16}/>}
          {card.id===selected?t('Selecionada','Selected'):t('Selecionar','Select')}</span>
      </button>
      {card.source&&<a className="external" href={card.source} target="_blank" rel="noreferrer">{t('Ficha do fabricante','Manufacturer specs')} <ArrowUpRight size={13}/></a>}
    </article>)}</div>
    {shown.length>limit&&<button type="button" className="secondary catalog-more" onClick={()=>setLimit(value=>value+24)}>{t('Mostrar mais modelos','Show more models')} · {shown.length-limit}</button>}
    {!shown.length&&<p className="empty"><Search size={18}/>{t('Nenhuma peça encontrada nesta etapa.','No parts match this step.')}</p>}
  </>
}

export function BuildWizard({t,build,update,children,onExample,game,target,onGameChange,onGamePlan}: {
  t:Translate;build:Build;update:(build:Build)=>void;children:ReactNode;onExample:()=>void;game:Game;target:Target;
  onGameChange:(game:Game)=>void;onGamePlan:()=>void
}) {
  const board = boardById(build.boardId)
  const ram = availableKits(build.cpu,build.boardId).find(kit=>kit.id===build.kitId)
  const [pending,setPending]=useState<Build|null>(null)
  const warning=useRef<HTMLDialogElement>(null)
  useEffect(()=>{if(pending) warning.current?.showModal()},[pending])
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
  const set = (fields:Partial<Build>)=>{
    const next=updatePlatform(build,fields)
    if(affectedBuildParts(build,next).length) setPending(next)
    else update(next)
  }
  const setAccessory=(fields:Partial<Accessories>)=>set({accessories:{...accessories,...fields}})
  const sockets = compatibleBoards(build.cpu,build.boardId)
  const socketTypes = [...new Set(sockets.filter(item=>!item.pending).map(item=>item.socket))]
  const memoryTypes = [...new Set(sockets.filter(item=>!item.pending).map(item=>item.ddr))]
  const kitList = availableKits(build.cpu,build.boardId)
  const exactProfile=game.profiles.find(profile=>sameTarget(profile,target))
  const reference=exactProfile?.requirements??game.recommended??game.minimum
  const referenceLabel=exactProfile?targetLabel(t,exactProfile):
    game.recommended?t('Requisitos recomendados','Recommended requirements'):t('Requisitos mínimos','Minimum requirements')
  const guideReference={
    cpu:reference.cpuText??(reference.cpu.join(' / ')||t('Sem modelo listado','No model listed')),
    gpu:reference.gpuText??(reference.gpu.join(' / ')||t('Sem modelo listado','No model listed')),
    ram:reference.ram!==null?reference.ram+' GB':t('Quantidade não informada','Amount not listed'),
    drive:[storageLabel(reference.space??game.space),reference.driveSpec==='nvme'?'SSD NVMe':
      reference.driveSpec==='directstorage'?'SSD (DirectStorage)':reference.driveSpec==='hdd7200-or-ssd'?'HDD 7200 RPM / SSD':reference.ssd||game.ssd?'SSD':''].filter(Boolean).join(' · '),
  }
  const officialPart=t('Modelo listado pelo estúdio','Model listed by the studio')
  const firstKit=[...kitList].sort((a,b)=>a.capacity-b.capacity).find(kit=>reference.ram!==null&&kit.capacity>=reference.ram)
  const essentialsComplete=componentNames.slice(0,core).filter(Boolean).length
  const validations=buildReview(t,build)
  const reused=build.reused??[]
  function reuse(part:ReusedPart,value:string) {
    const reusable=reused.filter(item=>item!==part)
    if(!value){update({...build,reused:reusable});return}
    reusable.push(part)
    if(part==='gpu'){
      set({gpu:value,reused:reusable,...(build.gpu!==value?{gpuLength:0,requiredWatts:0,gpu8pin:null}:{})})
      return
    }
    const nextBoard=boardById(value)
    set({boardId:value,reused:reusable,...(build.cpu&&!nextBoard?.cpus.includes(build.cpu)?{cpu:''}:{})})
  }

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
      cards=desktopCPUs.filter(cpu=>!reused.includes('board')||!board||board.cpus.includes(cpu)).map(cpu=>{
        const eligible=compatibleBoards(cpu)
        const verified=eligible.filter(item=>!item.pending)
        const memory=[...new Set(verified.map(item=>item.ddr))]
        return {id:cpu,title:cpu,family:cpuInfo(cpu).brand,tag:verified[0]?.socket,meta:memory.length?memory.join(' / '):t('Confira quais placas-mãe aceitam este processador','Check which motherboards support this processor'),
          guide:reference.cpu.includes(cpu)?officialPart:undefined,choose:()=>set({cpu})}
      }).sort((a,b)=>Number(Boolean(b.guide))-Number(Boolean(a.guide))||Number(Boolean(b.tag))-Number(Boolean(a.tag)))
      break
    case 'board':
      cards=sockets.map(item=>({id:item.id,title:item.pending?t('Placa-mãe fora do catálogo','Motherboard outside the catalog'):item.name,tag:item.ddr,meta:item.pending?t('Escolha o DDR informado na ficha da sua placa. Soquete e BIOS ficam a conferir.','Choose the DDR listed in your board specs. Socket and BIOS remain unverified.'):item.socket+' · '+item.format+' · '+item.slots+' '+t('slots','slots'),source:item.source,choose:()=>set({boardId:item.id})}))
      break
    case 'ram':
      cards=kitList.map(kit=>({id:kit.id,title:kit.modules+' × '+kit.perModule+' GB',tag:kit.ddr,meta:kit.capacity+' GB '+t('no total','total'),
        guide:kit.id===firstKit?.id?t('Menor kit disponível que atende à quantidade de RAM','Smallest available kit that meets the RAM amount'):undefined,
        choose:()=>set({kitId:kit.id,ram:kit.capacity})}))
      break
    case 'gpu':
      cards=gpus.map(name=>({id:name,title:name,meta:t('Placa de vídeo dedicada','Dedicated graphics card'),
        family:gpuInfo(name).brand,
        guide:reference.gpu.includes(name)?officialPart:undefined,
        choose:()=>{if(build.gpu!==name)set({gpu:name as GPU,gpuLength:0,requiredWatts:0,gpu8pin:null})}}))
        .sort((a,b)=>Number(Boolean(b.guide))-Number(Boolean(a.guide)))
      break
    case 'drive':
      cards=[
        {id:'ssd',title:'SSD',meta:t('Use esta opção quando o jogo exigir SSD.','Choose this for games that require an SSD.'),choose:()=>set({drive:'ssd'})},
        {id:'hdd',title:'HD (HDD)',meta:t('Confira os jogos que exigem SSD na revisão.','Check which games require an SSD in the review.'),choose:()=>set({drive:'hdd'})},
      ]
      break
  }

  const advice = {
    cpu:t('Comece pelo processador. Os modelos da ficha do jogo aparecem em destaque.','Start with the processor. Models listed in the game specs are highlighted.'),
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

  const beginnerGuide={
    cpu:t('O processador cuida das tarefas do jogo e define quais placas-mãe você pode usar. Se a ficha listar Intel e AMD, são alternativas. Escolha um dos modelos.','The CPU handles game logic and determines which motherboards you can use. If Intel and AMD are listed, they are alternatives. Choose one model.'),
    board:t('A placa-mãe conecta as peças. Soquete é o encaixe do processador. DDR é a geração da memória. Confira na ficha da placa o seu modelo de processador e a versão da BIOS exigida.','The motherboard connects your parts. The socket is where the CPU fits. DDR is the memory generation. Check the board’s CPU support list and required BIOS version.'),
    ram:t('RAM é a memória usada enquanto o jogo está aberto. Um kit de 2 × 8 GB tem dois módulos e 16 GB no total. Compare o total em GB com o que o jogo pede.','RAM is memory used while the game is running. A 2 × 8 GB kit has two modules and 16 GB in total. Compare the total in GB with the game’s requirements.'),
    gpu:t('A placa de vídeo desenha a imagem do jogo. Compare o nome completo, inclusive sufixos e variantes de memória quando a ficha mencionar. Antes da compra, confira o tamanho e os conectores do modelo exato.','The graphics card draws the game image. Compare the full name, including suffixes and memory variants when listed. Before buying, check the exact model’s size and connectors.'),
    drive:t('É onde os jogos ficam instalados. A lista do montador escolhe o tipo de disco. Confira na ficha do jogo quantos GB livres ele pede e se exige SSD ou NVMe.','This is where games are installed. The builder selects the drive type. Check the game’s free space requirement and whether it specifies an SSD or NVMe.'),
    cooler:t('O cooler tira calor do processador. Veja se ele já acompanha a CPU. Para comprar outro, confira o encaixe e o espaço no gabinete.','The cooler removes heat from the CPU. Check if one comes with the processor. If buying another, check its mount and case clearance.'),
    psu:t('A fonte alimenta o PC. Procure a potência recomendada na ficha da placa de vídeo e os conectores do modelo exato. Use esses dados nos campos abaixo.','The power supply powers the PC. Look up the graphics card’s recommended wattage and exact connectors, then enter those values below.'),
    case:t('O gabinete precisa acomodar a placa-mãe e a placa de vídeo. Procure o formato da placa-mãe e o limite de comprimento da GPU na ficha do gabinete.','The case must fit the motherboard and graphics card. Look up the motherboard form factor and GPU length limit in the case specifications.'),
    fans:t('As ventoinhas movimentam o ar dentro do gabinete. Confira quantas vêm instaladas e quais tamanhos cabem nos pontos livres.','Fans move air through the case. Check which fans come installed and the sizes supported by the remaining mounts.'),
    extras:t('Use esta etapa para anotar itens que você precisa, como adaptador Wi-Fi ou controladora de ventoinhas.','Use this step for any extra items you need, such as a Wi-Fi adapter or fan controller.'),
    review:t('Você já pode testar os jogos. Abra os detalhes para verificar fonte, dimensões e conectores antes de comprar as peças.','You can now check your games. Open the details to verify power, dimensions and connectors before buying.'),
  }[step.id]

  return <div className="build-wizard" id="build-editor">
    <details className="panel reuse-panel">
      <summary>{t('Já tenho peças para reaproveitar','I have parts to reuse')}</summary>
      <div className="target-options-body">
        <p className="subtle">{t('Comece pela placa-mãe ou pela placa de vídeo. Ao reaproveitar uma placa-mãe, você verá os processadores que ela aceita no catálogo.','Start with a motherboard or graphics card. When reusing a motherboard, you’ll see the CPUs it supports in the catalog.')}</p>
        <Select label={t('Placa-mãe que já tenho','Motherboard I already own')} value={reused.includes('board')?build.boardId:''} onChange={value=>reuse('board',value)}>
          <option value="">{t('Nenhuma selecionada','None selected')}</option>{boards.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}
        </Select>
        <PartPicker t={t} label={t('Placa de vídeo que já tenho','Graphics card I already own')} icon={<Layers3 size={15}/>}
          placeholder={t('Buscar uma placa de vídeo','Search for a graphics card')} options={gpus} value={reused.includes('gpu')?build.gpu:''} onChange={value=>reuse('gpu',value)}/>
        {reused.length>0&&<p className="subtle">{t('Peças reaproveitadas aparecem na lista de compra.','Reused parts appear on the shopping list.')}</p>}
      </div>
    </details>
    {pending&&<dialog ref={warning} className="panel build-change" aria-labelledby="build-change-title" onCancel={()=>setPending(null)}>
      <h3 id="build-change-title">{t('Confira o que vai mudar','Review what will change')}</h3>
      <ul>{affectedBuildParts(build,pending).map(part=><li key={part}>{part==='cpu'?t('O processador atual será removido.','The current processor will be removed.'):
        part==='board'?t('Você precisará escolher outra placa-mãe.','You will need to choose another motherboard.'):
        part==='ram'?t('Você precisará escolher outro kit de RAM.','You will need to choose another RAM kit.'):
        t('As medidas e os requisitos da placa de vídeo anterior serão removidos.','The old graphics card measurements and requirements will be cleared.')}</li>)}</ul>
      <div className="panel-actions">
        <button type="button" className="secondary" onClick={()=>setPending(null)}>{t('Cancelar troca','Cancel change')}</button>
        <button type="button" className="primary" onClick={()=>{update(pending);setPending(null)}}>{t('Aplicar troca','Apply change')}</button>
      </div>
    </dialog>}
    <div className="wizard-progress-top">
      <p>{optionalStep?t('Detalhes opcionais','Optional details'):t('Peças principais','Main parts')} <strong>{optionalStep?(index-core+1)+'/'+(review-core):essentialsComplete+'/'+core}</strong></p>
      {essentialsComplete===core&&index<review&&<button type="button" className="text-button" onClick={()=>move(review)}>{t('Ir para a revisão','Go to review')}<ArrowRight size={15}/></button>}
    </div>
    <div className="wizard-board">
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
        <div className="wizard-guide" key={step.id}>
          <p><CircleHelp size={16} aria-hidden="true"/>{beginnerGuide}</p>
          {(step.id==='cpu'||step.id==='gpu'||step.id==='ram'||step.id==='drive')&&<details className="quick-details">
            <summary>{t('Referência de ','Reference for ')}{game.name}</summary>
            <div className="target-options-body">
              <Select label={t('Jogo de referência','Reference game')} value={game.id} onChange={id=>{
                const next=games.find(item=>item.id===id)
                if(next) onGameChange(next)
              }}>{games.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</Select>
              <p className="subtle">{referenceLabel} · {guideReference[step.id]}</p>
              <a className="external" href={exactProfile?game.source:game.requirementsSource??game.source} target="_blank" rel="noreferrer">{t('Abrir ficha oficial','Open official specs')} <ArrowUpRight size={13}/></a>
            </div>
          </details>}
          {step.id==='cpu'&&<div className="panel-actions">
            <button className="text-button" type="button" onClick={onGamePlan}>{t('Quero ajuda para escolher o conjunto','Help me choose a build')} <ArrowRight size={15}/></button>
            <button className="text-button wizard-mobile-example" type="button" onClick={onExample}>{t('Carregar montagem de exemplo','Load an example build')}</button>
          </div>}
        </div>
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
        {(step.id==='psu'||step.id==='case'||step.id==='review')&&<section className="wizard-validation">
          <h3>{t('Conferência antes da compra','Checks before buying')}</h3>
          <ul className="build-review-list">{validations.filter(item=>step.id==='review'||item.page===index).map(item=><li key={item.id}>
            <div><strong>{item.label}</strong>
              {item.status!=='pass'&&<p className="subtle">{item.action}</p>}
              {item.status!=='pass'&&item.source&&<a className="external" href={item.source} target="_blank" rel="noreferrer">{t('Abrir ficha do fabricante','Open manufacturer specs')} <ArrowUpRight size={14}/></a>}
              {step.id==='review'&&item.status!=='pass'&&!item.source&&<button className="text-button" type="button" onClick={()=>move(item.page)}>{t('Abrir etapa','Open step')} <ArrowRight size={14}/></button>}
            </div>
            <strong className={item.status}>{item.status==='pass'?t('Verificado','Checked'):item.status==='fail'?t('Incompatível','Mismatch'):t('A conferir','Needs review')}</strong>
          </li>)}</ul>
        </section>}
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
