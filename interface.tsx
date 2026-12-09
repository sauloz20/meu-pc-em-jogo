import { useEffect, useState } from 'react'
import { Activity, ArrowDown, ArrowLeftRight, ArrowRight, ArrowUpRight, Bookmark, Check, CircleHelp, Cpu, Gamepad2, Globe2, Layers3, Link2, ListFilter, Monitor, Plus, Search, Trash2 } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { emptyPC, examplePC, games, type Game, type PC, type Target } from './data'
import { analyze, assess, catalogStatus, completePC, type CatalogStatus, type Part, type Status } from './engine'
import { createShareLink, defaultGame, getRoute, normalizePC, read, restorePC, save, steamRanking, type Screen } from './session'
import { CatalogControls, Favorite, GameCover, PartsFields, Select, TargetFields, memoryLabel, partLabels, statusLabels, storageLabel, targetLabel, type CatalogFilter, type Translate } from './ui'
import './style.css'

type Language = 'pt'|'en'
type SavedBuild = {id:string;name:string;pc:PC}
const launcherCover = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/9c8b8fd6ebb2c84a1c38541369e6c05db7f1fbe0/ss_9c8b8fd6ebb2c84a1c38541369e6c05db7f1fbe0.1920x1080.jpg?t=1793054556'
const order: CatalogStatus[] = ['aligned','recommended','minimum','unknown','below','incomplete']
const byId = (id:string) => games.find(game=>game.id===id) ?? defaultGame
const viewportScroll = () => window.scrollTo({top:0,behavior:'auto'})
const matches = (name:string, query:string) => name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').includes(query.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,''))

function PageTitle({t,screen}: {t:Translate;screen:'test'|'build'}) {
  const test = screen==='test'
  return <div className="screen-intro"><p className="kicker">{test?<Activity size={16}/>:<Cpu size={16}/>} {test?t('TESTAR MEU PC','CHECK MY PC'):t('MONTAR UM PC','PC BUILDER')}</p>
    <h1>{test?t('Seu PC roda esse jogo?','Can your PC run this game?'):t('Monte antes de comprar.','Build before you buy.')}</h1>
    <p>{test?t('Escolha um jogo e compare seu PC com a meta que você quer alcançar.','Choose a game and check your PC against the way you want to play.'):t('Escolha as peças e explore os jogos que a sua configuração pode rodar.','Choose your parts and explore what your build can run.')}</p>
  </div>
}

function ShareButton({t,screen,game,target,pc}: {t:Translate;screen:'test'|'build';game:Game;target:Target;pc:PC}) {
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

function RequirementsTable({t,game,pc}: {t:Translate;game:Game;pc:PC}) {
  const [level,setLevel] = useState<'minimum'|'recommended'>('minimum')
  const requirement = (level==='recommended' ? game.recommended : undefined) ?? game.minimum
  const checks = assess(game,pc,requirement)
  const label = partLabels(t)
  const descriptions:Record<Part,string> = {
    cpu:requirement.cpuText ?? (requirement.cpu.join(' / ') || '—'),
    gpu:requirement.gpuText ?? (requirement.gpuRule==='any' ? t('Qualquer GPU','Any GPU') : requirement.gpu.join(' / ') || '—'),
    ram:memoryLabel(requirement.ram),
    drive:storageLabel(requirement.space ?? game.space)+((game.ssd || requirement.ssd)?t(' · SSD obrigatório',' · SSD required'):game.ssdSuggested?t(' · SSD recomendado',' · SSD recommended'):''),
  }
  const resultText:Record<Status,string>={pass:t('Atende','Meets'),fail:t('Abaixo','Below'),unknown:t('Sem confirmação','Unconfirmed')}
  return <div className="requirements">
    <div className="requirements-head"><h3>{t('Requisitos oficiais','Official requirements')}</h3><div className="switch" role="group" aria-label={t('Nível dos requisitos','Requirement level')}><button aria-pressed={level==='minimum'} onClick={()=>setLevel('minimum')}>{t('Mínimo','Minimum')}</button>{game.recommended&&<button aria-pressed={level==='recommended'} onClick={()=>setLevel('recommended')}>{t('Recomendado','Recommended')}</button>}</div></div>
    <div className="table-wrap"><table><thead><tr><th>{t('Peça','Part')}</th><th>{t('Referência do jogo','Game requirement')}</th><th>{t('Seu PC','Your PC')}</th></tr></thead><tbody>
      {(['cpu','gpu','ram','drive'] as Part[]).map(part=><tr key={part}><th scope="row">{label[part]}</th><td>{descriptions[part]}</td><td className={checks[part]}>{part==='drive'&&!(game.ssd||requirement.ssd)?'—':resultText[checks[part]]}</td></tr>)}
    </tbody></table></div>
    <a className="external" href={game.source} target="_blank" rel="noreferrer">{t('Consultar fonte oficial','View official source')} <ArrowUpRight size={15}/></a>
  </div>
}

function ResultPanel({t,game,pc,target,setTarget,favorite,toggleFavorite,openCompare}: {t:Translate;game:Game;pc:PC;target:Target;setTarget:(target:Target)=>void;favorite:boolean;toggleFavorite:()=>void;openCompare:()=>void}) {
  const result = analyze(game,pc,target)
  const labels = {
    incomplete:t('Informe as peças do seu PC','Add your PC parts'),
    aligned:t('Seu PC se alinha à meta','Your PC matches the target profile'),
    targetGap:t('Há peças abaixo da meta','Some parts fall below this target'),
    minimumGap:t('Seu PC fica abaixo do mínimo','Your PC falls below minimum specs'),
    unknown:t('Ainda não dá para confirmar esta meta','This target needs more data'),
  }
  const branch = result.verdict==='minimumGap'?t('Comparação com os requisitos mínimos','Comparison against minimum requirements'):
    result.profile?t(result.exact?'Perfil oficial':'Referência oficial mais exigente', result.exact?'Official profile':'More demanding official reference')+' · '+targetLabel(t,result.profile):
      t('A fonte informa requisitos gerais para este jogo.','The source lists general requirements for this game.')
  const parts = partLabels(t)
  const candidates:Record<Part,string> = {cpu:result.requirements.cpu.join(' / '),gpu:result.requirements.gpu.join(' / '),ram:memoryLabel(result.requirements.ram),drive:'SSD'}
  const needed = (['gpu','cpu','ram','drive'] as Part[]).filter(part=>result.checks[part]==='fail')
  return <div className="analysis-panel panel">
    <div className="analysis-game"><GameCover game={game}/><div><span>{game.genre[t('pt','en')==='pt'?0:1]}{game.space!==null?' · '+storageLabel(game.space):''}</span><h2>{game.name}</h2></div><Favorite t={t} name={game.name} active={favorite} toggle={toggleFavorite}/></div>
    <div className="analysis-content">
      <h3>{t('Como você quer jogar?','How do you want to play?')}</h3>
      <TargetFields t={t} target={target} onChange={setTarget}/>
      <div aria-live="polite"><motion.div key={game.id+result.verdict+targetLabel(t,target)} className={'verdict '+result.verdict} initial={{opacity:.65,y:3}} animate={{opacity:1,y:0}} transition={{duration:.2}}>
        <span>{result.verdict==='aligned'?<Check size={20}/>:<CircleHelp size={20}/>}</span>
        <div><strong>{labels[result.verdict]}</strong><p>{branch}</p></div>
      </motion.div></div>
      {result.alternative&&result.verdict!=='aligned'&&<button className="secondary lighter" onClick={()=>{const {resolution,quality,fps}=result.alternative!;setTarget({resolution,quality,fps})}}>{t('Tentar uma configuração mais leve','Try lighter settings')} · {targetLabel(t,result.alternative)} <ArrowRight size={15}/></button>}
      {needed.length>0 && (result.verdict==='minimumGap' || result.verdict==='targetGap') && <div className="upgrade-callout"><h3>{t('Peças a revisar','Parts to review')}</h3>{needed.map(part=><p key={part}><strong>{parts[part]}</strong><span>{candidates[part]}</span></p>)}</div>}
      <RequirementsTable key={game.id} t={t} game={game} pc={pc}/>
      <div className="panel-actions"><button className="secondary" onClick={openCompare}><ArrowLeftRight size={17}/>{t('Simular upgrade','Simulate an upgrade')}</button><ShareButton t={t} screen="test" game={game} target={target} pc={pc}/></div>
    </div>
  </div>
}

export default function App() {
  const [browserRoute] = useState(getRoute)
  const [language,setLanguage] = useState<Language>(()=>read<string>('mpj-language',navigator.language.startsWith('pt')?'pt':'en')==='en'?'en':'pt')
  const [screen,setScreen] = useState<Screen>(browserRoute.screen)
  const [game,setGame] = useState(browserRoute.game ?? defaultGame)
  const [target,setTarget] = useState(browserRoute.target)
  const [testPC,setTestPC] = useState(()=>browserRoute.screen==='test'&&browserRoute.shared?browserRoute.shared:restorePC('check'))
  const [buildPC,setBuildPC] = useState(()=>browserRoute.screen==='build'&&browserRoute.shared?browserRoute.shared:restorePC('build'))
  const [inspectionPC,setInspectionPC] = useState<PC|null>(null)
  const [comparePC,setComparePC] = useState<PC|null>(null)
  const [favorites,setFavorites] = useState<string[]>(()=>read('mpj-favorites',[]))
  const [savedBuilds,setSavedBuilds] = useState<SavedBuild[]>(()=>read('mpj-builds',[]))
  const [buildName,setBuildName] = useState('')
  const [notice,setNotice] = useState('')
  const [homeQuery,setHomeQuery] = useState('')
  const [buildQuery,setBuildQuery] = useState('')
  const [homeFilter,setHomeFilter] = useState<CatalogFilter>('all')
  const [buildFilter,setBuildFilter] = useState<CatalogFilter>('all')
  const [buildSort,setBuildSort] = useState('popular')
  const [buildMatch,setBuildMatch] = useState('all')
  const t:Translate = (pt,en)=>language==='pt'?pt:en
  const status = statusLabels(t)
  const activePC = inspectionPC ?? testPC
  useEffect(()=>{ document.documentElement.lang=language==='pt'?'pt-BR':'en' },[language])
  useEffect(()=>{
    function restoreRoute() {
      const next = getRoute()
      setScreen(next.screen)
      setInspectionPC(null)
      setComparePC(null)
      setTarget(next.target)
      if(next.game) setGame(next.game)
      if(next.shared) {
        if(next.screen==='test') setTestPC(next.shared)
        if(next.screen==='build') setBuildPC(next.shared)
      }
    }
    window.addEventListener('popstate',restoreRoute)
    return ()=>window.removeEventListener('popstate',restoreRoute)
  },[])

  function navigate(next:Screen, selected?:Game, candidate?:PC) {
    setScreen(next)
    if(selected) setGame(selected)
    setInspectionPC(next==='test' ? candidate ?? null : null)
    setComparePC(null)
    const url = new URL(location.pathname,location.origin)
    url.hash = next==='test' ? selected?.id ?? game.id : next==='build'?'build':''
    if(url.href!==location.href) history.pushState(null,'',url)
    viewportScroll()
  }
  function goCatalog() {
    if(screen!=='home') navigate('home')
    requestAnimationFrame(()=>document.getElementById('catalog')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}))
  }
  function updateTest(pc:PC) {setTestPC(pc);save('mpj-pc-check',pc)}
  function updateBuild(pc:PC) {setBuildPC(pc);save('mpj-pc-build',pc);setNotice('')}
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
    if(!completePC(buildPC)) {setNotice(t('Escolha CPU, GPU e RAM para salvar.','Choose a CPU, GPU and RAM before saving.'));return}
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
  const buildGames=games.filter(item=>inCatalog(item,buildQuery,buildFilter))
    .map(item=>({item, fit:catalogStatus(item,buildPC,target)}))
    .filter(({fit})=>buildMatch==='all'||(buildMatch==='playable'&&['aligned','recommended','minimum'].includes(fit))||fit===buildMatch)
    .sort((a,b)=>buildSort==='fit'?order.indexOf(a.fit)-order.indexOf(b.fit):buildSort==='name'?a.item.name.localeCompare(b.item.name):0)

  return <MotionConfig reducedMotion="user">
    <header className="header"><div className="wrap top">
      <a className="brand" href="./" onClick={event=>{event.preventDefault();navigate('home')}}><span className="logo"><Gamepad2 size={22}/></span>Meu PC <span>em Jogo</span></a>
      <nav aria-label={t('Navegação principal','Main navigation')}><button onClick={goCatalog}><Gamepad2 size={17}/>{t('Jogos','Games')}</button><button aria-current={screen==='test'?'page':undefined} onClick={()=>navigate('test')}><Activity size={17}/>{t('Testar PC','Check PC')}</button><button aria-current={screen==='build'?'page':undefined} onClick={()=>navigate('build')}><Cpu size={17}/>{t('Montar PC','Build PC')}</button></nav>
      <button className="language" onClick={()=>{const next=language==='pt'?'en':'pt';setLanguage(next);save('mpj-language',next)}} aria-label={t('Mudar para inglês','Switch to Portuguese')}><Globe2 size={16}/>{language.toUpperCase()}</button>
    </div></header>

    <main className="wrap">
      {screen==='home'&&<>
        <section className="hero">
          <div className="hero-copy"><h1>{t('Seu PC roda','What can')}<br/><em>{t('quais jogos?','your PC run?')}</em></h1>
            <p>{t('Descubra o que roda no seu PC ou monte um novo com os jogos que você quer jogar em mente.','See what your PC can run or plan a new build around the games you want to play.')}</p>
            <div className="actions"><button className="primary" onClick={()=>navigate('test')}><Activity size={18}/>{t('Testar meu PC','Check my PC')}<ArrowRight size={17}/></button><button className="secondary" onClick={()=>navigate('build')}><Plus size={19}/>{t('Montar um PC','Build a PC')}</button></div>
          </div>
          <div className="spotlight" style={{backgroundImage:'linear-gradient(180deg,transparent 20%,#090c16d9 71%,#090c16), url('+launcherCover+')'}}>
            <div className="spotlight-body"><p className="kicker"><span className="dot"/>{t('DESTAQUE DA STEAM','STEAM SPOTLIGHT')}</p><h2>Counter-Strike 2</h2><button className="spotlight-link" onClick={()=>navigate('test',byId('counter-strike-2'))}>{t('Ver requisitos','Check requirements')} <ArrowUpRight size={17}/></button></div>
          </div>
        </section>
        <section id="catalog" className="section catalog">
          <div className="section-head"><div><p className="kicker"><Gamepad2 size={16}/>{t('BIBLIOTECA','LIBRARY')}</p><h2>{t('Explore os jogos','Explore the games')}</h2></div><a className="external" href={steamRanking} target="_blank" rel="noreferrer">{t('Ranking ao vivo na Steam','Live Steam ranking')} <ArrowUpRight size={15}/></a></div>
          <CatalogControls t={t} query={homeQuery} setQuery={setHomeQuery} filter={homeFilter} setFilter={setHomeFilter}/>
          <p className="catalog-note" aria-live="polite">{homeGames.length} {homeGames.length===1?t('jogo','game'):t('jogos','games')}{homeFilter==='steam'&&t(' · Ranking consultado em 09/12/2026',' · Ranking captured Dec 9, 2026')}</p>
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
          <aside className="panel pc-panel">
            <div className="panel-title"><span className="tile"><Gamepad2 size={18}/></span><h2>{t('Escolher jogo','Choose a game')}</h2></div>
            <Select label={t('Jogo','Game')} value={game.id} onChange={id=>{const item=byId(id);setGame(item);history.replaceState(null,'',location.pathname+'#'+id)}}>{games.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</Select>
            <div className="panel-divider"/>
            <div className="panel-title"><span className="tile"><Monitor size={18}/></span><h2>{inspectionPC?t('Montagem em análise','Build under review'):t('Meu PC','My PC')}</h2><button className="text-button" onClick={()=>inspectionPC?setInspectionPC(null):updateTest(examplePC)}>{inspectionPC?t('Usar meu PC','Use my PC'):t('Usar exemplo','Load example')}</button></div>
            <PartsFields t={t} pc={activePC} onChange={inspectionPC?setInspectionPC:updateTest}/>
            <p className="subtle">{t('O resultado se atualiza conforme você escolhe as peças.','Results update as you choose parts.')}</p>
          </aside>
          <ResultPanel t={t} game={game} pc={activePC} target={target} setTarget={setTarget} favorite={favorites.includes(game.id)} toggleFavorite={()=>toggleFavorite(game.id)} openCompare={()=>{setComparePC({...activePC});requestAnimationFrame(()=>document.getElementById('comparison')?.scrollIntoView({block:'start'}))}} />
        </div>
        {comparePC&&<section className="panel compare-section" id="comparison"><div className="section-head"><h2>{t('Compare antes de trocar','Compare before upgrading')}</h2><button className="text-button" onClick={()=>setComparePC(null)}>{t('Fechar','Close')}</button></div>
          <div className="comparison-layout"><div><h3>{t('Peças da nova configuração','Parts in the new setup')}</h3><PartsFields t={t} pc={comparePC} onChange={setComparePC}/></div>
          <div className="table-wrap"><table><thead><tr><th>{t('Jogo','Game')}</th><th>{t('PC atual','Current PC')}</th><th>{t('Com upgrade','With upgrade')}</th></tr></thead><tbody>{games.slice().sort((a,b)=>Number(b.id===game.id)-Number(a.id===game.id)).map(item=><tr key={item.id}><th scope="row">{item.name}</th><td>{status[catalogStatus(item,activePC,target)]}</td><td>{status[catalogStatus(item,comparePC,target)]}</td></tr>)}</tbody></table></div></div>
        </section>}
      </>}
      {screen==='build'&&<>
        <PageTitle t={t} screen="build"/>
        <div className="build-workspace">
          <aside className="panel pc-panel">
            <div className="panel-title"><span className="tile"><Cpu size={18}/></span><h2>{t('Sua montagem','Your build')}</h2><button className="text-button" onClick={()=>updateBuild(examplePC)}>{t('Usar exemplo','Load example')}</button></div>
            <PartsFields t={t} pc={buildPC} onChange={updateBuild}/>
            <form className="save-form" onSubmit={saveBuild}><label className="plain-field">{t('Nome da montagem','Build name')}<input value={buildName} maxLength={50} onChange={event=>setBuildName(event.target.value)} placeholder={t('Ex. PC 1080p','E.g. 1080p PC')}/></label><button className="primary" type="submit"><Bookmark size={16}/>{t('Salvar montagem','Save build')}</button></form>
            {notice&&<p className="subtle notice" role="status">{notice}</p>}
            <div className="panel-actions"><ShareButton t={t} screen="build" game={game} target={target} pc={buildPC}/><button className="text-button" onClick={()=>updateBuild(emptyPC)}>{t('Limpar peças','Clear parts')}</button></div>
            {savedBuilds.length>0&&<div className="saved"><h3>{t('Montagens salvas','Saved builds')}</h3><ul>{savedBuilds.map(item=><li key={item.id}><button className="saved-name" onClick={()=>updateBuild(normalizePC(item.pc))}>{item.name}</button><button className="icon-button" aria-label={t('Excluir ','Delete ')+item.name} onClick={()=>removeBuild(item.id)}><Trash2 size={15}/></button></li>)}</ul></div>}
          </aside>
          <section className="panel build-results">
            <div className="panel-title"><span className="tile"><Layers3 size={18}/></span><h2>{t('Jogos para esta montagem','Games for this build')}</h2></div>
            <TargetFields t={t} target={target} onChange={setTarget}/>
            <div className="build-metrics" aria-live="polite"><div><strong>{games.filter(item=>catalogStatus(item,buildPC,target)==='aligned').length}</strong><span>{t('Na meta','Match target')}</span></div><div><strong>{games.filter(item=>['aligned','recommended','minimum'].includes(catalogStatus(item,buildPC,target))).length}</strong><span>{t('Atendem a uma referência','Meet a reference')}</span></div><div><strong>{games.length}</strong><span>{t('No catálogo','In the catalog')}</span></div></div>
            <CatalogControls t={t} query={buildQuery} setQuery={setBuildQuery} filter={buildFilter} setFilter={setBuildFilter}/>
            <div className="pair build-filters">
              <Select label={t('Resultado','Result')} icon={<ListFilter size={15}/>} value={buildMatch} onChange={setBuildMatch}><option value="all">{t('Qualquer resultado','Any result')}</option><option value="aligned">{t('Atendem à meta','Match the target')}</option><option value="playable">{t('Atendem a alguma referência','Meet a reference')}</option></Select>
              <Select label={t('Ordenar por','Sort by')} icon={<ListFilter size={15}/>} value={buildSort} onChange={setBuildSort}><option value="popular">{t('Ranking da Steam','Steam ranking')}</option><option value="fit">{t('Melhor resultado','Best match')}</option><option value="name">{t('Nome','Name')}</option></Select>
            </div>
            <ul className="build-list">{buildGames.map(({item,fit})=><li key={item.id}><button className="build-row" onClick={()=>navigate('test',item,buildPC)}><GameCover game={item}/><span><strong>{item.name}</strong><small>{item.genre[language==='pt'?0:1]}{item.space!==null?' · '+storageLabel(item.space):''}</small></span><span className={'fit '+fit}>{status[fit]}</span><ArrowUpRight size={16}/></button><Favorite t={t} name={item.name} active={favorites.includes(item.id)} toggle={()=>toggleFavorite(item.id)}/></li>)}</ul>
            {!buildGames.length&&<p className="empty"><Search size={19}/>{t('Nenhum jogo com esses filtros.','No games match these filters.')}</p>}
          </section>
        </div>
      </>}
      <details className="method panel" id="method"><summary><CircleHelp size={18}/>{t('Como a análise funciona','How the analysis works')}<ArrowDown size={15}/></summary><p>{t('Comparamos CPU, GPU, RAM e tipo de disco com os requisitos de Windows publicados pelos estúdios. Usamos faixas aproximadas para peças equivalentes. Quando a fonte descreve resolução, qualidade e FPS, mostramos a meta oficial. O desempenho real varia com drivers e configurações gráficas.','We compare CPU, GPU, RAM and drive type with published Windows requirements. Similar parts are grouped into approximate tiers. When a source documents resolution, settings and FPS, we show the official target. Actual performance varies with drivers and graphics settings.')}</p><p>{t('O montador analisa desempenho. Para comprar, confira também a compatibilidade entre placa-mãe, memória, fonte e gabinete.','The builder checks performance. Before buying, also check motherboard, RAM, PSU and case compatibility.')}</p></details>
    </main>
    <footer className="wrap footer"><div><Gamepad2 size={19}/><strong>Meu PC em Jogo</strong></div><p>{t('Configurações e favoritos salvos neste navegador.','Setups and favorites are saved in this browser.')}</p><a href="https://github.com/sauloz20/meu-pc-em-jogo" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={14}/></a></footer>
  </MotionConfig>
}
