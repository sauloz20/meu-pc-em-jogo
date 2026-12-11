import { lazy, Suspense, useEffect, useState } from 'react'
import { Activity, ArrowDown, ArrowLeftRight, ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, CircleHelp, Cpu, Gamepad2, Globe2, Layers3, Link2, ListFilter, Play, Search, Trash2 } from 'lucide-react'
import { emptyPC, examplePC, games, type Game, type PC, type Target } from './data'
import { analyze, assess, catalogStatus, completePC, sameTarget, type CatalogStatus, type Part, type Status } from './engine'
import { cleanBuild, createShareLink, defaultGame, defaultTarget, getRoute, read, restorePC, save, steamRanking, type Screen } from './session'
import { CatalogControls, Favorite, GameCover, PartsFields, Select, TargetOptions, memoryLabel, missingParts, partLabels, statusLabels, storageLabel, targetLabel, type CatalogFilter, type Translate } from './ui'
import { PartPicker } from './part-picker'
import { BuildPlanner } from './advanced-builder'
import { BuildWizard } from './build-wizard'
import { Benchmarks, PlayAdvice } from './game-features'
import { boards, buildReady, emptyBuild, type Build } from './platform'
import { activeProfileKey, pcProfilesKey, readPCProfiles, samePC, type PCProfile } from './pc-profiles'
import { UpgradeComparison } from './upgrade-comparison'
import { CompareBuilds, ShoppingSheet, type SavedBuild } from './build-extras'
import { optionsForGame } from './plans'
import { useEntrance } from './entrance'
import './style.css'
import './design.css'

const HardwareComparison=lazy(()=>import('./hardware-comparison'))
type Language = 'pt'|'en'
const exampleBuild:Build={...emptyBuild,...examplePC,boardId:'a520m-a-pro',kitId:'DDR4-2x8'}
const exampleCheckPC:PC={cpu:'Intel Core i5-8400',gpu:'GTX 1650',ram:16,drive:'ssd'}
const launcherCover = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/9c8b8fd6ebb2c84a1c38541369e6c05db7f1fbe0/ss_9c8b8fd6ebb2c84a1c38541369e6c05db7f1fbe0.1920x1080.jpg?t=1793054556'
const order: CatalogStatus[] = ['aligned','recommended','minimum','unknown','below','incomplete']
const checkKey = (game:Game, pc:PC, target:Target) => JSON.stringify([game.id,pc.cpu,pc.gpu,pc.ram,pc.drive,target.resolution,target.quality,target.fps])
const byId = (id:string) => games.find(game=>game.id===id) ?? defaultGame
const gameNames = games.map(game=>game.name)
const viewportScroll = () => window.scrollTo({top:0,behavior:'auto'})
const matches = (name:string, query:string) => name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').includes(query.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,''))

function PageTitle({t,screen}: {t:Translate;screen:'test'|'build'}) {
  const test = screen==='test'
  return <div className="screen-intro" data-page-enter><p className="kicker">{test?<Activity size={16}/>:<Cpu size={16}/>} {test?t('TESTAR MEU PC','CHECK MY PC'):t('MONTAR UM PC','PC BUILDER')}</p>
    <h1>{test?t('Seu PC roda esse jogo?','Can your PC run this game?'):t('Monte um PC para os seus jogos','Build a PC for your games')}</h1>
    <p>{test?t('Escolha um jogo, informe as peças e confira como seu PC deve rodá-lo.','Choose a game, enter your parts, and see how your PC should run it.'):t('Escolha uma peça por vez. Na revisão, teste a montagem em um jogo.','Choose one part at a time. On the review screen, check the build against a game.')}</p>
  </div>
}

function ShareButton({t,screen,game,target,pc}: {t:Translate;screen:'test'|'build';game:Game;target:Target;pc:PC|Build}) {
  const [copiedLink,setCopiedLink] = useState('')
  const [manual,setManual] = useState(false)
  const value = createShareLink(screen,game.id,target,pc)
  const copied = copiedLink===value
  return <div className="share-control">
    <button className="secondary" type="button" onClick={async()=>{
      try { await navigator.clipboard.writeText(value); setCopiedLink(value); setManual(false) }
      catch { setManual(true); setCopiedLink('') }
    }}>{copied?<Check size={16}/>:<Link2 size={16}/>} {copied?t('Link copiado','Link copied'):t('Compartilhar','Share')}</button>
    {manual&&<input aria-label={t('Link para compartilhar','Share link')} readOnly value={value} onFocus={event=>event.currentTarget.select()}/>}
  </div>
}

function RequirementsTable({t,game,pc,target}: {t:Translate;game:Game;pc:PC;target:Target}) {
  const profile = game.profiles.find(option=>sameTarget(option,target))
  const [level,setLevel] = useState('minimum')
  const requirement = (level==='recommended' ? game.recommended : level==='profile' ? profile?.requirements : undefined) ?? game.minimum
  const checks = assess(game,pc,requirement)
  const label = partLabels(t)
  const descriptions:Record<Part,string> = {
    cpu:requirement.cpuText ?? (requirement.cpu.join(' / ') || '—'),
    gpu:requirement.gpuText ?? (requirement.gpuRule==='any' ? t('Qualquer GPU','Any GPU') : requirement.gpu.join(' / ') || '—'),
    ram:memoryLabel(requirement.ram),
    drive:storageLabel(requirement.space ?? game.space)+(
      requirement.driveSpec==='nvme'?' · SSD NVMe':
      requirement.driveSpec==='directstorage'?' · SSD (DirectStorage)':
      requirement.driveSpec==='hdd7200-or-ssd'?' · HDD 7200 RPM / SSD':
      (game.ssd || requirement.ssd)?t(' · SSD obrigatório',' · SSD required'):game.ssdSuggested?t(' · SSD recomendado',' · SSD recommended'):''),
  }
  const resultText:Record<Status,string>={pass:t('Atende','Meets'),fail:t('Abaixo','Below'),unknown:t('Sem confirmação','Unconfirmed')}
  return <div className="requirements">
    <div className="requirements-head"><h3>{t('Requisitos oficiais de Windows','Official Windows requirements')}</h3>
      <div className="switch" role="group" aria-label={t('Nível dos requisitos','Requirement level')}>
        <button aria-pressed={level==='minimum'} onClick={()=>setLevel('minimum')}>{t('Mínimo','Minimum')}</button>
        {game.recommended&&<button aria-pressed={level==='recommended'} onClick={()=>setLevel('recommended')}>{t('Recomendado','Recommended')}</button>}
        {profile&&<button aria-pressed={level==='profile'} onClick={()=>setLevel('profile')}>{t('Meta atual','Current target')}</button>}
      </div></div>
    <div className="table-wrap"><table><thead><tr><th>{t('Peça','Part')}</th><th>{t('Referência do jogo','Game requirement')}</th><th>{t('Seu PC','Your PC')}</th></tr></thead><tbody>
      {(['cpu','gpu','ram','drive'] as Part[]).map(part=><tr key={part}><th scope="row">{label[part]}</th><td>{descriptions[part]}</td><td className={checks[part]}>{part==='drive'&&!(game.ssd||requirement.ssd||requirement.driveSpec)?'-':resultText[checks[part]]}</td></tr>)}
    </tbody></table></div>
    <p className="subtle">{t('Confira também o espaço livre, o Windows, os drivers e os demais requisitos da fonte.','Also check available space, Windows, drivers, and the other requirements in the source.')}</p>
    <div className="panel-actions">
      <a className="external" href={level==='profile'?game.source:game.requirementsSource ?? game.source} target="_blank" rel="noreferrer">{t('Consultar ficha oficial','View official specs')} <ArrowUpRight size={15}/></a>
      <a className="external" href={game.store} target="_blank" rel="noreferrer">{t('Página na Steam','Steam page')} <ArrowUpRight size={15}/></a>
    </div>
  </div>
}

function ResultPanel({t,game,pc,target,setTarget,tryTarget,favorite,toggleFavorite,openCompare,resultRun}: {
  t:Translate;game:Game;pc:PC;target:Target;setTarget:(target:Target)=>void;tryTarget:(target:Target)=>void;
  favorite:boolean;toggleFavorite:()=>void;openCompare:(candidate?:PC)=>void;resultRun:number|null
}) {
  const resultAnimation=useEntrance<HTMLDivElement>('[data-verdict]',resultRun,6)
  const result = analyze(game,pc,target)
  const fit = catalogStatus(game,pc,target)
  const complete = completePC(pc)
  const requested = targetLabel(t,target)
  const titles: Record<CatalogStatus,string> = {
    incomplete:t('Informe as peças do seu PC para começar','Add your PC parts to get started'),
    aligned:t('Suas peças correspondem ao perfil oficial','Your parts match the official profile'),
    recommended:t('Suas peças correspondem ao recomendado','Your parts match the recommended specs'),
    minimum:t('Suas peças correspondem ao mínimo','Your parts match the minimum specs'),
    below:t('Seu PC fica abaixo do mínimo','Your PC falls below the minimum specs'),
    unknown:t('Ainda faltam dados para concluir','More data is needed for a result'),
  }
  const part = partLabels(t)
  const needed = (['gpu','cpu','ram','drive'] as const).filter(item=>result.checks[item]==='fail')
  const gaps = needed.map(item=>part[item]).join(' · ')
  const alternative = result.verdict!=='aligned' ? result.alternative : undefined
  const referenceUpgrade = resultRun!==null && !alternative
    ? optionsForGame(game,pc,target,[game],'boardId' in pc ? pc as Build : undefined)[0] : undefined
  const candidates:Record<Part,string> = {
    cpu:result.requirements.cpuText ?? result.requirements.cpu.join(' / '),
    gpu:result.requirements.gpuText ?? result.requirements.gpu.join(' / '),
    ram:memoryLabel(result.requirements.ram),
    drive:result.requirements.driveSpec==='directstorage'?'SSD (DirectStorage)':result.requirements.driveSpec==='nvme'?'SSD NVMe':'SSD',
  }
  const installed:Record<Part,string> = {cpu:pc.cpu,gpu:pc.gpu,ram:memoryLabel(pc.ram),drive:pc.drive.toUpperCase()}
  const targetMessage = !complete ? t('Escolha processador, placa de vídeo e memória RAM para ver o resultado.','Select a processor, graphics card, and RAM to see your result.') :
    result.verdict==='minimumGap' ? t('Abaixo do requisito mínimo — ','Below the minimum requirement — ')+gaps+'.' :
    result.verdict==='aligned' ? t('Meta publicada pelo estúdio — ','Publisher’s target — ')+requested+'.' :
    result.verdict==='targetGap' ? t('Abaixo do perfil oficial para ','Below the official profile for ')+requested+' — '+gaps+'.' :
    t('Ainda não dá para confirmar o desempenho em ','Performance is still unconfirmed at ')+requested+'.'
  const hasPublishedTarget = Boolean(result.profile)
  const outsideProfile = !hasPublishedTarget
  const actionable = result.verdict==='minimumGap' || result.verdict==='targetGap'
  const useRecommended=outsideProfile&&fit==='recommended'&&Boolean(game.recommended)
  const summaryRequirements=useRecommended?game.recommended!:result.requirements
  const summaryChecks=useRecommended?result.recommended!:result.checks
  const summaryLevel=useRecommended?t('Ficha recomendada','Recommended specs'):
    result.profile&&result.verdict!=='minimumGap'?t('Perfil da meta','Target profile'):t('Ficha mínima','Minimum specs')
  const unknownReason=(item:Part)=>{
    if(item==='cpu'||item==='gpu') return summaryRequirements[item].length
      ? t('O estúdio não lista este modelo. Ainda não dá para saber se atende.','The studio does not list this model. We cannot tell if it meets the requirement.')
      : t('A ficha não lista modelos comparáveis para este campo','The spec sheet has no comparable listed models for this field')
    if(item==='ram') return t('Quantidade não publicada na ficha','Memory amount absent from the spec sheet')
    return summaryRequirements.driveSpec==='nvme'?t('Confirme se o SSD é NVMe','Check whether the SSD is NVMe'):
      summaryRequirements.driveSpec==='directstorage'?t('Confirme a compatibilidade com DirectStorage','Check DirectStorage compatibility'):
      summaryRequirements.driveSpec==='hdd7200-or-ssd'&&pc.drive==='hdd'?t('Confirme se o HD é de 7.200 RPM','Check whether the HDD runs at 7,200 RPM'):
      t('Informe o tipo de disco','Enter the drive type')
  }
  const tone = actionable?'minimumGap':['aligned','recommended','minimum'].includes(fit)?'aligned':fit
  const title = result.verdict==='targetGap'?t('Uma peça fica abaixo do requisito da meta','A component falls below the target requirements'):
    alternative?t('Seu PC atende a um perfil mais leve','Your PC meets a lighter profile'):titles[fit]

  return <section className="analysis-panel panel" id="pc-result" aria-labelledby="result-step" tabIndex={-1}>
    <div className="analysis-game"><GameCover game={game}/><div><span>{game.genre[t('pt','en')==='pt'?0:1]}{game.space!==null?' · '+storageLabel(game.space):''}</span><h2>{game.name}</h2></div><Favorite t={t} name={game.name} active={favorite} toggle={toggleFavorite}/></div>
    <div className="analysis-content">
      <h3 className="step-heading" id="result-step"><span className="step-index">3</span>{t('Veja o resultado','See your result')}</h3>
      <div ref={resultAnimation} aria-live="polite">{resultRun===null ? <div className="verdict"><span><CircleHelp size={20}/></span><div>
        <h4>{complete?t('Pronto para analisar','Ready to check'):titles.incomplete}</h4>
        <p>{complete?t('Clique em Ver resultado para analisar este jogo com as suas peças.','Select See result to check this game with your parts.'):targetMessage}</p>
      </div></div> : <div className={'verdict '+tone} data-verdict>
        <span>{tone==='aligned'?<Check size={20}/>:<CircleHelp size={20}/>}</span>
        <div><h4>{title}</h4><p>{targetMessage}</p>
          {outsideProfile&&<p>{t('Não há perfil oficial cadastrado para essa combinação de resolução, qualidade e FPS.','There is no official profile in the catalog for this combination of resolution, quality and FPS.')}</p>}
        </div>
      </div>}</div>
      {resultRun!==null&&<div className="first-next">
        {alternative?<button className="primary" type="button" onClick={()=>tryTarget({resolution:alternative.resolution,quality:alternative.quality,fps:alternative.fps})}>
          {t('Testar em ','Check at ')}{targetLabel(t,alternative)} <ArrowRight size={16}/>
        </button>:referenceUpgrade?<div>
          <button className="primary" type="button" onClick={()=>openCompare(referenceUpgrade.next)}>{t('Comparar com ','Compare with ')}{referenceUpgrade.partLabel} <ArrowRight size={16}/></button>
          <p className="subtle">{t('Esta opção atende ao requisito de ','This option meets the requirement for ')}{part[referenceUpgrade.part].toLowerCase()}.</p>
        </div>:fit!=='aligned'&&<p className="subtle">{t('A ficha disponível não confirma qual troca resolveria essa meta.','The available specs do not confirm which upgrade would meet this target.')}</p>}
        {!alternative&&!referenceUpgrade&&game.profiles.length>0&&outsideProfile&&<button type="button" className="text-button" onClick={()=>{
          const settings=document.getElementById('published-game-settings')
          settings?.focus({preventScroll:true})
          settings?.scrollIntoView({block:'start'})
        }}>{t('Ver configurações do estúdio','See publisher settings')} <ArrowDown size={15}/></button>}
      </div>}
      <TargetOptions t={t} target={target} onChange={setTarget}/>
      {resultRun!==null&&<div className="diagnosis-panel">
        <h3>{t('O que foi conferido','What we checked')} <small>{summaryLevel}</small></h3>
        <ul className="diagnosis-list">{(['cpu','gpu','ram','drive'] as const).map(item=>{
          const check=summaryChecks[item]
          const optional=item==='drive'&&!game.ssd&&!summaryRequirements.ssd&&!summaryRequirements.driveSpec
          return <li key={item}><strong>{part[item]}</strong><span className={optional?'':check}>
            {optional?t('Tipo de disco sem exigência nesta ficha','No drive type required in these specs'):
              check==='pass'?t('Confere com o requisito','Matches this requirement'):
              check==='fail'?t('Abaixo do requisito','Below this requirement'):unknownReason(item)}
          </span></li>
        })}</ul>
        {game.profiles.length>0&&<div className="diagnosis-profiles" id="published-game-settings" tabIndex={-1}>
          <h3>{t('Configurações divulgadas pelo estúdio','Settings published by the studio')}</h3>
          <div className="panel-actions">{game.profiles.map(profile=><button key={targetLabel(t,profile)} type="button" className="secondary"
            aria-pressed={sameTarget(profile,target)} onClick={()=>tryTarget({resolution:profile.resolution,quality:profile.quality,fps:profile.fps})}>{targetLabel(t,profile)}</button>)}</div>
        </div>}
      </div>}
      {resultRun!==null&&<div className="result-next">
        <PlayAdvice t={t} game={game} pc={pc} target={target} apply={tryTarget} compare={openCompare}/>
        <button className="secondary" onClick={()=>openCompare()}><ArrowLeftRight size={17}/>{t('Comparar upgrades','Compare upgrades')}</button>
      </div>}
      <details className="quick-details result-details" key={game.id}><summary><ListFilter size={16}/><span>{t('Ver detalhes técnicos','See technical details')}</span><ChevronDown size={16}/></summary>
        {game.notes&&<p className="subtle">{game.notes[t('pt','en')==='pt'?0:1]}</p>}
        <p className="subtle">{t('A comparação usa a ficha oficial. O FPS real depende das condições do teste.','The comparison uses official specs. Actual FPS depends on test conditions.')}</p>
        {resultRun!==null&&actionable&&needed.length>0&&<div className="upgrade-callout"><h3>{t('O que precisa mudar','What needs to change')}</h3>
          <ul>{needed.map(item=><li key={item}><strong>{part[item]}</strong><span>{t('Seu PC: ','Your PC: ')}{installed[item]} · {result.verdict==='minimumGap'?t('O jogo pede: ','The game requires: '):t('Para esta meta: ','For this target: ')}{candidates[item]}</span></li>)}</ul></div>}
        <RequirementsTable key={requested} t={t} game={game} pc={pc} target={target}/>
      </details>
      <Benchmarks key={game.id} t={t} game={game} pc={pc} target={target}/>
      {resultRun!==null&&<div className="panel-actions"><ShareButton t={t} screen="test" game={game} target={target} pc={pc}/></div>}
    </div>
  </section>
}


export default function App() {
  const [browserRoute] = useState(getRoute)
  const [language,setLanguage] = useState<Language>(()=>read<string>('mpj-language',navigator.language.startsWith('pt')?'pt':'en')==='en'?'en':'pt')
  const [screen,setScreen] = useState<Screen>(browserRoute.screen)
  const screenAnimation=useEntrance<HTMLElement>('[data-page-enter]',screen)
  const [game,setGame] = useState(browserRoute.game ?? defaultGame)
  const [target,setTarget] = useState(browserRoute.target)
  const [pcProfiles,setPCProfiles] = useState(readPCProfiles)
  const [activeProfileId,setActiveProfileId] = useState(()=>read(activeProfileKey,''))
  const [testPC,setTestPC] = useState(()=>pcProfiles.find(profile=>profile.id===activeProfileId)?.pc ?? restorePC('check'))
  const [profileName,setProfileName] = useState(()=>pcProfiles.find(profile=>profile.id===activeProfileId)?.name ?? '')
  const [profileBoard,setProfileBoard] = useState(()=>pcProfiles.find(profile=>profile.id===activeProfileId)?.boardId ?? '')
  const [profileNotice,setProfileNotice] = useState('')
  const [buildPC,setBuildPC] = useState(()=>browserRoute.sharedBuild ?? cleanBuild(read('mpj-pc-build',emptyBuild)))
  const [inspectionPC,setInspectionPC] = useState<PC|null>(()=>browserRoute.screen==='test'?browserRoute.shared??null:null)
  const [inspectionKind,setInspectionKind] = useState<'example'|'build'|'shared'>('shared')
  const [showErrors,setShowErrors] = useState(false)
  const [check,setCheck] = useState<{key:string;run:number}|null>(null)
  const [comparison,setComparison] = useState<{candidate?:PC}|null>(null)
  const [favorites,setFavorites] = useState<string[]>(()=>read('mpj-favorites',[]))
  const [savedBuilds,setSavedBuilds] = useState<SavedBuild[]>(()=>read('mpj-builds',[]))
  const [wizardRevision,setWizardRevision] = useState(0)
  const [buildName,setBuildName] = useState('')
  const [notice,setNotice] = useState('')
  const [homeQuery,setHomeQuery] = useState('')
  const [buildQuery,setBuildQuery] = useState('')
  const [homeFilter,setHomeFilter] = useState<CatalogFilter>('all')
  const [buildFilter,setBuildFilter] = useState<CatalogFilter>('all')
  const [buildSort,setBuildSort] = useState('fit')
  const [buildMatch,setBuildMatch] = useState('all')
  const [buildPath,setBuildPath] = useState<'manual'|'games'>('manual')
  const t:Translate = (pt,en)=>language==='pt'?pt:en
  const status = statusLabels(t)
  const activePC = inspectionPC ?? testPC
  const activeProfile=pcProfiles.find(profile=>profile.id===activeProfileId)
  const readyToTest = completePC(activePC)
  const autoCheck=Boolean(inspectionPC||activeProfile&&samePC(activeProfile.pc,testPC))
  const resultRun = readyToTest ? check?.key===checkKey(game,activePC,target) ? check.run : autoCheck?0:null : null
  const readyToBuild = buildReady(buildPC)
  useEffect(()=>{ document.documentElement.lang=language==='pt'?'pt-BR':'en' },[language])
  useEffect(()=>{
    function restoreRoute() {
      const next = getRoute()
      setScreen(next.screen)
      setInspectionPC(next.screen==='test'?next.shared??null:null)
      setInspectionKind('shared')
      setShowErrors(false)
      setComparison(null)
      setCheck(null)
      setTarget(next.target)
      if(next.game) setGame(next.game)
      if(next.shared) {
        if(next.sharedBuild) {
          setBuildPC(next.sharedBuild)
          setWizardRevision(revision=>revision+1)
        }
      }
    }
    window.addEventListener('popstate',restoreRoute)
    return ()=>window.removeEventListener('popstate',restoreRoute)
  },[])

  function navigate(next:Screen, selected?:Game, candidate?:PC, example=false) {
    setScreen(next)
    if(selected) setGame(selected)
    setInspectionPC(next==='test' ? candidate ?? null : null)
    setInspectionKind(example?'example':'build')
    setShowErrors(false)
    setComparison(null)
    const nextTarget = example ? defaultTarget : target
    if(example) setTarget(nextTarget)
    if (next==='test' && candidate && completePC(candidate)) runCheck(selected ?? game,candidate,nextTarget)
    else setCheck(null)
    const url = new URL(location.pathname,location.origin)
    url.hash = next==='test' ? selected?.id ?? game.id : next==='build'||next==='compare'?next:''
    if(next==='compare'&&screen==='compare') return
    if(url.href!==location.href) history.pushState(null,'',url)
    viewportScroll()
    if(candidate&&next==='test') focusResult()
  }
  function goCatalog() {
    if(screen!=='home') navigate('home')
    requestAnimationFrame(()=>document.getElementById('catalog')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}))
  }
  function runCheck(game:Game,pc:PC,target:Target) {
    setCheck(previous=>({key:checkKey(game,pc,target),run:(previous?.run ?? 0)+1}))
  }
  function focusResult() {
    requestAnimationFrame(()=>{
      const panel = document.getElementById('pc-result')
      panel?.focus({preventScroll:true})
      panel?.scrollIntoView({block:'start'})
    })
  }
  function showResult(event:React.FormEvent) {
    event.preventDefault()
    const firstMissing=missingParts(activePC)[0]
    if(firstMissing) {
      setShowErrors(true)
      requestAnimationFrame(()=>document.getElementById('test-'+firstMissing)?.focus())
      return
    }
    setShowErrors(false)
    runCheck(game,activePC,target)
    focusResult()
  }
  function chooseGame(name:string) {
    const item=games.find(game=>game.name===name)
    if(!item || item.id===game.id) return
    setGame(item)
    setComparison(null)
    const url=new URL(location.href)
    url.hash=item.id
    history.replaceState(null,'',url)
    if(resultRun!==null) runCheck(item,activePC,target)
  }
  function changeTestTarget(next:Target) {
    setTarget(next)
    if(resultRun!==null) runCheck(game,activePC,next)
  }
  function updateTest(pc:PC) {
    if(pc.cpu!==testPC.cpu) setProfileBoard('')
    setTestPC(pc)
    save('mpj-pc-check',pc)
    setProfileNotice('')
    setComparison(null)
  }
  function choosePCProfile(id:string) {
    const profile=pcProfiles.find(item=>item.id===id)
    setActiveProfileId(profile?.id??'')
    save(activeProfileKey,profile?.id??'')
    updateTest(profile?.pc??emptyPC)
    setProfileName(profile?.name??'')
    setProfileBoard(profile?.boardId??'')
    setCheck(null)
    setShowErrors(false)
  }
  function storeProfile(copy:boolean) {
    if(!completePC(testPC)||!profileName.trim()) {
      setProfileNotice(t('Informe o nome, o processador, a placa de vídeo e a RAM.','Enter a name, processor, graphics card, and RAM.'))
      return
    }
    const profile={id:!copy&&activeProfile?activeProfile.id:crypto.randomUUID(),name:profileName.trim(),pc:testPC,boardId:profileBoard}
    const next=pcProfiles.some(item=>item.id===profile.id)?pcProfiles.map(item=>item.id===profile.id?profile:item):[...pcProfiles,profile]
    setPCProfiles(next)
    setActiveProfileId(profile.id)
    save(pcProfilesKey,next)
    save(activeProfileKey,profile.id)
    setProfileNotice(t('PC salvo neste navegador.','PC saved in this browser.'))
    setShowErrors(false)
  }
  function removePCProfile() {
    if(!activeProfile) return
    const next=pcProfiles.filter(item=>item.id!==activeProfile.id)
    setPCProfiles(next)
    save(pcProfilesKey,next)
    setActiveProfileId('')
    save(activeProfileKey,'')
    setProfileName('')
    setProfileNotice(t('Perfil removido. As peças continuam no formulário.','Profile removed. Its parts are still in the form.'))
  }
  function updateBuild(pc:Build) {setBuildPC(pc);save('mpj-pc-build',pc);setNotice('')}
  function loadBuild(build:Build) {
    updateBuild(build)
    setBuildPath('manual')
    setBuildName('')
    setWizardRevision(revision=>revision+1)
    requestAnimationFrame(()=>document.getElementById('build-editor')?.scrollIntoView({block:'start'}))
  }
  function toggleFavorite(id:string) {
    const updated=favorites.includes(id)?favorites.filter(item=>item!==id):[...favorites,id]
    setFavorites(updated)
    save('mpj-favorites',updated)
  }
  function inCatalog(item:Game, query:string, filter:CatalogFilter) {
    return matches(item.name,query) && (filter==='all' || (filter==='steam' && item.steamRank!==undefined) || (filter==='free' && item.free) || (filter==='favorites' && favorites.includes(item.id)))
  }
  function saveBuild(event:React.FormEvent) {
    event.preventDefault()
    if(!buildReady(buildPC)) {setNotice(t('Selecione processador, placa-mãe, RAM e placa de vídeo para salvar.','Select a CPU, motherboard, RAM, and graphics card before saving.'));return}
    const next=[...savedBuilds,{id:crypto.randomUUID(),name:buildName.trim()||t('Montagem ','Build ')+(savedBuilds.length+1),pc:buildPC}]
    setSavedBuilds(next)
    save('mpj-builds',next)
    setBuildName('')
    setNotice(t('Montagem salva neste navegador.','Build saved in this browser.'))
  }
  function removeBuild(id:string) {
    const next=savedBuilds.filter(item=>item.id!==id)
    setSavedBuilds(next)
    save('mpj-builds',next)
  }
  const homeGames=games.filter(item=>inCatalog(item,homeQuery,homeFilter))
  const buildResults = games.map(item=>({item,fit:catalogStatus(item,buildPC,target)}))
  const buildGames=buildResults.filter(({item})=>inCatalog(item,buildQuery,buildFilter))
    .filter(({fit})=>buildMatch==='all'||(buildMatch==='playable'&&['aligned','recommended','minimum'].includes(fit))||fit===buildMatch)
    .sort((a,b)=>buildSort==='fit'?order.indexOf(a.fit)-order.indexOf(b.fit):buildSort==='name'?a.item.name.localeCompare(b.item.name):0)

  return <div className={'site-shell screen-'+screen}>
    <header className="header"><div className="wrap top">
      <a className="brand" href="./" onClick={event=>{event.preventDefault();navigate('home')}}><span className="logo"><Gamepad2 size={22}/></span>Meu PC <span>em Jogo</span></a>
      <nav aria-label={t('Navegação principal','Main navigation')}><button onClick={goCatalog}><Gamepad2 size={17}/>{t('Jogos','Games')}</button><button aria-current={screen==='test'?'page':undefined} onClick={()=>navigate('test')}><Activity size={17}/>{t('Testar PC','Check PC')}</button><button aria-current={screen==='build'?'page':undefined} onClick={()=>navigate('build')}><Cpu size={17}/>{t('Montar PC','Build PC')}</button><button aria-current={screen==='compare'?'page':undefined} onClick={()=>navigate('compare')}><ArrowLeftRight size={17}/>{t('Comparar peças','Compare hardware')}</button></nav>
      <button className="language" onClick={()=>{const next=language==='pt'?'en':'pt';setLanguage(next);save('mpj-language',next)}} aria-label={t('Mudar para inglês','Switch to Portuguese')}><Globe2 size={16}/>{language.toUpperCase()}</button>
    </div></header>

    <main className="wrap" ref={screenAnimation}>
      {screen==='compare'&&<Suspense fallback={<p className="screen-intro" role="status">{t('Carregando o comparador…','Loading hardware comparison…')}</p>}><HardwareComparison t={t}/></Suspense>}
      {screen==='home'&&<>
        <section className="hero" aria-labelledby="home-title">
          <div className="hero-copy">
            <h1 id="home-title" data-page-enter>{t('Seu PC roda esse jogo?','Can your PC run this game?')}</h1>
            <p className="home-intro">{t('Escolha um jogo e compare os requisitos com as peças do seu PC.','Pick a game and compare its requirements with your PC parts.')}</p>
            <form className="hero-search input-search" onSubmit={event=>{
              event.preventDefault()
              if(homeQuery.trim()&&homeGames.length===1) navigate('test',homeGames[0])
              else goCatalog()
            }}>
              <Search size={19} aria-hidden="true"/><input type="search" aria-label={t('Pesquisar jogo na página inicial','Search for a game from home')}
                placeholder={t('Ex.: GTA V ou Forza','E.g. GTA V or Forza')} value={homeQuery}
                onChange={event=>{setHomeQuery(event.target.value);setHomeFilter('all')}}/>
              <button type="submit" className="primary">{t('Buscar jogo','Find game')} <ArrowRight size={16} aria-hidden="true"/></button>
            </form>
            <button className="text-button home-example" onClick={()=>navigate('test',defaultGame,exampleCheckPC,true)}><Play size={15} aria-hidden="true"/>{t('Experimentar com um PC de exemplo','Try with an example PC')}</button>
          </div>
          <div className="home-choices" role="group" aria-label={t('Ferramentas do Meu PC em Jogo','Meu PC em Jogo tools')}>
          <button className="home-choice home-choice-primary" onClick={()=>navigate('test')}>
            <span className="home-choice-icon"><Activity size={21} aria-hidden="true"/></span>
            <span><strong>{t('Testar meu PC','Check my PC')}</strong><small>{t('Veja se seu PC atende aos requisitos.','See if your PC meets the requirements.')}</small></span>
            <ArrowRight size={18} aria-hidden="true"/>
          </button>
          <button className="home-choice" onClick={()=>navigate('build')}>
            <span className="home-choice-icon"><Cpu size={21} aria-hidden="true"/></span>
            <span><strong>{t('Montar um PC','Build a PC')}</strong><small>{t('Escolha peças que funcionam juntas.','Choose parts that work together.')}</small></span>
            <ArrowRight size={18} aria-hidden="true"/>
          </button>
          <button className="home-choice" onClick={()=>navigate('compare')}>
            <span className="home-choice-icon"><ArrowLeftRight size={21} aria-hidden="true"/></span>
            <span><strong>{t('Comparar peças','Compare hardware')}</strong><small>{t('Veja a diferença entre duas CPUs ou GPUs.','See how two CPUs or GPUs differ.')}</small></span>
            <ArrowRight size={18} aria-hidden="true"/>
          </button>
          </div>
          <figure className="spotlight" data-page-enter>
            <div className="spotlight-frame">
              <img className="hero-scene" src={launcherCover} alt="" width={1920} height={1080} fetchPriority="high"/>
              <span className="spotlight-tag"><Gamepad2 size={15} aria-hidden="true"/>{t('Destaque da Steam','Steam spotlight')}</span>
            </div>
            <figcaption className="spotlight-body">
              <h2>Counter-Strike 2</h2>
              <button className="spotlight-link" onClick={()=>navigate('test',byId('counter-strike-2'))}>{t('Ver requisitos','Check requirements')} <ArrowUpRight size={17} aria-hidden="true"/></button>
            </figcaption>
          </figure>
        </section>
        <section id="catalog" className="section catalog" aria-labelledby="catalog-title">
          <div className="section-head"><h2 id="catalog-title">{t('Explore os jogos','Explore the games')}</h2><a className="external" href={steamRanking} target="_blank" rel="noreferrer">{t('Ranking ao vivo na Steam','Live Steam ranking')} <ArrowUpRight size={15}/></a></div>
          <CatalogControls t={t} query={homeQuery} setQuery={setHomeQuery} filter={homeFilter} setFilter={setHomeFilter}
            steamLabel={t('Mais jogados · 09/12/2026','Most played · Dec 9, 2026')}/>
          <p className="catalog-note" aria-live="polite">{homeGames.length} {homeGames.length===1?t('jogo','game'):t('jogos','games')}</p>
          <div className="game-grid">{homeGames.map(item=><article className="game-card" key={item.id}>
            <button className="card-link" onClick={()=>navigate('test',item)}><div className="card-image"><GameCover game={item}/>{item.steamRank&&<span className="rank">#{item.steamRank}</span>}</div>
              <div className="game-info"><div><span>{item.genre[language==='pt'?0:1]}{item.free?' · '+t('Gratuito','Free to play'):''}</span><strong>{item.name}</strong></div><ArrowUpRight size={19}/></div></button>
            <Favorite t={t} name={item.name} active={favorites.includes(item.id)} toggle={()=>toggleFavorite(item.id)}/>
          </article>)}</div>
          {!homeGames.length&&<p className="empty"><Search size={20}/>{t('Nenhum jogo encontrado com esses filtros.','No games match these filters.')}</p>}
        </section>
      </>}
      {screen==='test'&&<>
        <PageTitle t={t} screen="test"/>
        <div className="test-workspace">
          <form className="panel pc-panel" onSubmit={showResult} data-page-enter>
            <div className="panel-title"><span className="step-index">1</span><h2>{t('Escolha o jogo','Choose a game')}</h2></div>
            <PartPicker t={t} id="test-game" label={t('Jogo','Game')} icon={<Gamepad2 size={15}/>} placeholder={t('Buscar jogo pelo nome','Search by game name')}
              options={gameNames} value={game.name} onChange={chooseGame} gamePicker/>
            <div className="panel-divider"/>
            <div className="panel-title"><span className="step-index">2</span><h2>{t('Informe as peças','Enter your parts')}</h2></div>
            {inspectionPC&&<p className="test-context"><strong>{inspectionKind==='example'?t('PC de exemplo','Example PC'):inspectionKind==='shared'?t('PC de um link','PC from a shared link'):t('Sua montagem','Your build')}</strong>
              <button type="button" className="text-button" onClick={()=>{setInspectionPC(null);setCheck(null);setShowErrors(false);setComparison(null)}}>{t('Usar meu PC','Use my PC')}</button></p>}
            {!inspectionPC&&pcProfiles.length>0&&<Select label={t('Meus PCs','My PCs')} value={activeProfile?.id??''} onChange={choosePCProfile}>
              <option value="">{t('Configuração nova','New configuration')}</option>
              {pcProfiles.map(profile=><option key={profile.id} value={profile.id}>{profile.name}</option>)}
            </Select>}
            {showErrors&&!readyToTest&&<p className="test-error" id="test-parts-error" role="alert">{t('Selecione as peças que faltam: ','Select the missing parts: ')}{missingParts(activePC).map(part=>partLabels(t)[part]).join(' · ')}.</p>}
            <PartsFields t={t} pc={activePC} onChange={inspectionPC?pc=>{setInspectionPC(pc);setComparison(null)}:updateTest} testForm showErrors={showErrors}/>
            <button className="primary see-result" type="submit">{t('Ver resultado','See result')} <ArrowRight size={16}/></button>
            {!inspectionPC&&<details className="quick-details pc-profile-controls">
              <summary><Bookmark size={16}/><span>{activeProfile?t('Editar PC salvo','Edit saved PC'):t('Salvar meu PC','Save my PC')}</span></summary>
              <div className="target-options-body">
                <label className="plain-field">{t('Nome do PC','PC name')}<input value={profileName} maxLength={50} onChange={event=>setProfileName(event.target.value)}
                  onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();storeProfile(false)}}}/></label>
                <Select label={t('Placa-mãe (opcional)','Motherboard (optional)')} value={profileBoard} onChange={setProfileBoard}>
                  <option value="">{t('Não informada ou fora do catálogo','Unknown or outside the catalog')}</option>
                  {boards.filter(board=>board.cpus.includes(testPC.cpu)||board.id===profileBoard).map(board=><option key={board.id} value={board.id}>{board.name}</option>)}
                </Select>
                <div className="panel-actions">
                  <button type="button" className="secondary" onClick={()=>storeProfile(false)}>{activeProfile?t('Atualizar perfil','Update profile'):t('Salvar perfil','Save profile')}</button>
                  {activeProfile&&<><button type="button" className="text-button" onClick={()=>storeProfile(true)}>{t('Salvar como outro PC','Save as another PC')}</button>
                    <button type="button" className="text-button" onClick={removePCProfile}>{t('Remover perfil','Remove profile')}</button></>}
                </div>
                {profileNotice&&<p className="subtle" role="status">{profileNotice}</p>}
              </div>
            </details>}
            {!inspectionPC&&<button type="button" className="text-button test-example" onClick={()=>navigate('test',game,exampleCheckPC,true)}><Play size={14}/>{t('Testar com um exemplo','Try an example')}</button>}
          </form>
          <ResultPanel t={t} game={game} pc={activePC} target={target} setTarget={changeTestTarget} resultRun={resultRun}
            tryTarget={next=>{changeTestTarget(next);focusResult()}} favorite={favorites.includes(game.id)} toggleFavorite={()=>toggleFavorite(game.id)} openCompare={candidate=>{
              setComparison({candidate})
              requestAnimationFrame(()=>{const section=document.getElementById('comparison');section?.focus({preventScroll:true});section?.scrollIntoView({block:'start'})})
            }} />
        </div>
        {resultRun!==null&&comparison&&<UpgradeComparison t={t} key={JSON.stringify(comparison.candidate??null)} game={game} library={games} pc={activePC}
          target={target} boardId={inspectionPC?('boardId' in inspectionPC?String(inspectionPC.boardId):''):profileBoard}
          candidate={comparison.candidate} onClose={()=>setComparison(null)}/>}
      </>}
      {screen==='build'&&<>
        <PageTitle t={t} screen="build"/>
        <div className="build-paths" role="group" aria-label={t('Como você quer montar?','How do you want to build?')}>
          <button type="button" className="secondary" aria-pressed={buildPath==='games'} onClick={()=>setBuildPath('games')}>{t('Montar a partir dos meus jogos','Build around my games')}</button>
          <button type="button" className="secondary" aria-pressed={buildPath==='manual'} onClick={()=>setBuildPath('manual')}>{t('Escolher peça por peça','Choose parts one at a time')}</button>
        </div>
        <p className="subtle build-start-help">{t('Primeiro PC? Comece pelos jogos para ver conjuntos de peças. Se já tem alguma peça em mente, escolha uma por vez.','First PC? Start with your games to see parts lists. If you already have a part in mind, choose one at a time.')}</p>
        <div hidden={buildPath!=='games'}><BuildPlanner t={t} target={target} setTarget={setTarget} apply={(build,game)=>{
          if(game) setGame(game)
          loadBuild(build)
        }}/></div>
        <div hidden={buildPath!=='manual'}>
        {savedBuilds.length>0&&<details className="panel wizard-saved"><summary>{t('Montagens salvas','Saved builds')}</summary>
          <ul>{savedBuilds.map(item=><li key={item.id}><button className="saved-name" onClick={()=>loadBuild(cleanBuild(item.pc))}>{item.name}</button><button className="icon-button" aria-label={t('Excluir ','Delete ')+item.name} onClick={()=>removeBuild(item.id)}><Trash2 size={15}/></button></li>)}</ul>
        </details>}
        <CompareBuilds t={t} current={buildPC} saved={savedBuilds.map(item=>({...item,pc:cleanBuild(item.pc)}))} target={target}/>
        <BuildWizard key={wizardRevision} t={t} build={buildPC} update={updateBuild} onExample={()=>loadBuild(exampleBuild)}
          game={game} target={target} onGameChange={setGame} onGamePlan={()=>{
            setBuildPath('games')
            requestAnimationFrame(()=>document.getElementById('game-build-title')?.focus())
          }}>
          {readyToBuild&&<div className="panel build-test-cta">
            <div><h3>{t('Veja como a montagem roda um jogo','See how this build runs a game')}</h3><p>{t('As peças já estarão preenchidas no teste.','Your parts will already be filled in.')}</p></div>
            <button className="primary" type="button" onClick={()=>navigate('test',game,buildPC)}><Gamepad2 size={17}/>{t('Testar esta montagem em um jogo','Check this build against a game')}<ArrowRight size={16}/></button>
          </div>}
          <section className="panel wizard-save">
            <form className="save-form" onSubmit={saveBuild}><label className="plain-field">{t('Nome da montagem','Build name')}<input value={buildName} maxLength={50} onChange={event=>setBuildName(event.target.value)} placeholder={t('Ex.: PC 1080p','E.g. 1080p PC')}/></label><button className="primary" type="submit"><Bookmark size={16}/>{t('Salvar montagem','Save build')}</button></form>
            {notice&&<p className="subtle notice" role="status">{notice}</p>}
            <div className="panel-actions"><ShareButton t={t} screen="build" game={game} target={target} pc={buildPC}/><button className="text-button" onClick={()=>loadBuild(emptyBuild)}>{t('Limpar peças da montagem','Clear build parts')}</button></div>
          </section>
          <ShoppingSheet t={t} build={buildPC} name={buildName}/>

          <section className="panel build-results">
            <div className="panel-title"><span className="tile"><Layers3 size={18}/></span><h2>{t('Jogos para esta montagem','Games for this build')}</h2></div>
            <TargetOptions t={t} target={target} onChange={setTarget}/>
            {readyToBuild ? <>
              <div className="build-metrics" aria-live="polite">
                <div><strong>{buildResults.filter(({fit})=>fit==='aligned').length}</strong><span>{t('Atendem à meta','Meet the target')}</span></div>
                <div><strong>{buildResults.filter(({fit})=>fit==='aligned'||fit==='recommended'||fit==='minimum').length}</strong><span>{t('Atendem a pelo menos uma referência','Meet at least one reference')}</span></div>
                <div><strong>{games.length}</strong><span>{t('Jogos no catálogo','Games in the catalog')}</span></div>
              </div>
              <p className="catalog-note">{t('Atender aos requisitos gerais é diferente de atingir uma meta de FPS.','Meeting general requirements and reaching a frame rate target are separate results.')}</p>
            <CatalogControls t={t} query={buildQuery} setQuery={setBuildQuery} filter={buildFilter} setFilter={setBuildFilter}/>
            <div className="pair build-filters">
              <Select label={t('Resultado','Result')} icon={<ListFilter size={15}/>} value={buildMatch} onChange={setBuildMatch}><option value="all">{t('Qualquer resultado','Any result')}</option><option value="aligned">{t('Atendem à meta','Match the target')}</option><option value="playable">{t('Atendem aos requisitos ou à meta','Meet requirements or target')}</option></Select>
              <Select label={t('Ordenar por','Sort by')} icon={<ListFilter size={15}/>} value={buildSort} onChange={setBuildSort}><option value="popular">{t('Ranking da Steam','Steam ranking')}</option><option value="fit">{t('Melhor resultado','Best match')}</option><option value="name">{t('Nome','Name')}</option></Select>
            </div>
            <ul className="build-list">{buildGames.map(({item,fit})=><li key={item.id}><button className="build-row" onClick={()=>navigate('test',item,buildPC)}><GameCover game={item}/><span><strong>{item.name}</strong><small>{item.genre[language==='pt'?0:1]}{item.space!==null?' · '+storageLabel(item.space):''}</small></span><span className={'fit '+fit}>{status[fit]}</span><ArrowUpRight size={16}/></button><Favorite t={t} name={item.name} active={favorites.includes(item.id)} toggle={()=>toggleFavorite(item.id)}/></li>)}</ul>
            {!buildGames.length&&<p className="empty"><Search size={19}/>{t('Nenhum jogo com esses filtros.','No games match these filters.')}</p>}
            </> : <p className="empty build-helper"><Cpu size={19}/>{t('Escolha processador, placa-mãe, RAM e placa de vídeo para ver quais jogos sua montagem atende.','Choose a processor, motherboard, RAM, and graphics card to see which games match your build.')}</p>}
          </section>
        </BuildWizard>
        </div>
      </>}
      <details className="method panel" id="method"><summary><CircleHelp size={18}/>{t('Como a análise funciona','How the analysis works')}<ArrowDown size={15}/></summary><p>{t('Comparamos os modelos de CPU e GPU, a quantidade de RAM e o tipo de disco com as fichas oficiais de Windows. Se a ficha não documentar a meta exata de resolução, qualidade e FPS, ela aparece como sem confirmação. Benchmarks da comunidade são medições publicadas com as condições do teste.','We compare CPU and GPU models, the amount of RAM and drive type against official Windows specs. If the specs do not document the exact resolution, preset and frame rate target, it remains unconfirmed. Community benchmarks are published measurements with their test conditions.')}</p><p>{t('O montador filtra placa-mãe e RAM por plataforma e confere gabinete e fonte com os dados informados. Antes de comprar, confira a versão da BIOS e a ficha do modelo exato.','The builder filters motherboards and RAM by platform and checks the case and PSU from the details you enter. Check the BIOS version and exact model specifications before buying.')}</p></details>
    </main>
    <footer className="wrap footer">
      <div><Gamepad2 size={19}/><strong>Meu PC em Jogo</strong></div>
      <p>{t('Configurações e favoritos salvos neste navegador.','Setups and favorites are saved in this browser.')}</p>
      {screen==='home'&&<a href="https://github.com/sauloz20" target="_blank" rel="noreferrer">
        <span>{t('Desenvolvido por','Developed by')} <strong>sauloz20</strong></span> <ArrowUpRight size={14} aria-hidden="true"/>
      </a>}
      <a href="https://github.com/sauloz20/meu-pc-em-jogo" target="_blank" rel="noreferrer">{t('Código no GitHub','Source code on GitHub')} <ArrowUpRight size={14} aria-hidden="true"/></a>
    </footer>
  </div>
}
