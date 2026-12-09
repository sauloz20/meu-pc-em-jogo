import { useState, type ReactNode } from 'react'
import { Activity, ArrowLeftRight, ArrowRight, ArrowUpRight, Check, ChevronDown, CircleHelp, Cpu, Gamepad2, Globe2, HardDrive, Layers3, MemoryStick, Monitor, Plus, Search, X } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { CPUs, GPUs, games, emptyPC, examplePC, type CPU, type GPU, type Game, type PC, type Target } from './data'
import { analyze, type Status } from './engine'
import './style.css'

type Language = 'pt' | 'en'
type Mode = 'check' | 'build'
const defaultTarget: Target = { resolution:1080, quality:2, fps:60 }
const pcKeys: Mode[] = ['check','build']
const qualityText = [['Baixo','Médio','Alto','Ultra'],['Low','Medium','High','Ultra']]

function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback } catch { return fallback }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Private browsing can restrict storage. */ }
}
function restorePC(mode: Mode): PC {
  const saved = read('mpj-pc-' + mode, emptyPC)
  return {
    cpu: Object.hasOwn(CPUs,saved.cpu) ? saved.cpu : '',
    gpu: Object.hasOwn(GPUs,saved.gpu) ? saved.gpu : '',
    ram: [4,8,12,16,24,32,48,64].includes(saved.ram) ? saved.ram : 0,
    drive: saved.drive === 'ssd' || saved.drive === 'hdd' ? saved.drive : '',
  }
}
function Select({label, children, value, change, icon}: {label:string;children:ReactNode;value:string|number;change:(value:string)=>void; icon?: ReactNode}) {
  return <label className="field"><span>{icon}{label}</span><div><select value={value} onChange={event=>change(event.target.value)}>{children}</select><ChevronDown size={15} aria-hidden="true" /></div></label>
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => read<string>('mpj-language', navigator.language.startsWith('pt') ? 'pt' : 'en') === 'en' ? 'en' : 'pt')
  const [mode,setMode] = useState<Mode>('check')
  const [pcs,setPCs] = useState(()=>({check:restorePC('check'),build:restorePC('build')}))
  const [gameId,setGameId] = useState(()=>games.find(game=>window.location.hash.slice(1)===game.id)?.id ?? games[0].id)
  const [target,setTarget] = useState(defaultTarget)
  const [query,setQuery] = useState('')
  const [compare,setCompare] = useState(false)
  const [upgrade,setUpgrade] = useState<PC>(emptyPC)
  const [onlyMatches,setOnlyMatches] = useState(false)
  const [submitted,setSubmitted] = useState(false)
  const t = (pt:string,en:string) => language === 'pt' ? pt : en
  document.documentElement.lang = t('pt-BR','en')
  const quality = qualityText[language==='pt'?0:1]
  const pc = pcs[mode]
  const game = games.find(item=>item.id===gameId) ?? games[0]
  const result = analyze(game,pc,target)
  const complete = Boolean(pc.cpu && pc.gpu && pc.ram)
  const headings = {
    aligned:t('Seu PC se alinha à meta','Your PC matches the target profile'),
    targetGap:t('Há peças abaixo do perfil da meta','Some parts fall below the target profile'),
    minimumGap:t('A configuração fica abaixo do mínimo','This setup falls below the minimum'),
    unknown:t('Ainda não dá para confirmar esta meta','This target needs more data'),
    incomplete:t('Adicione as peças para analisar','Add your parts to check performance'),
  }
  const statusText: Record<Status,string> = {
    pass:t('Atende à referência','Matches the reference'),fail:t('Abaixo da referência','Below the reference'),unknown:t('Dados insuficientes','Insufficient data'),
  }
  const profileLabel = (item:Target) => item.resolution+'p · '+quality[item.quality]+' · '+item.fps+' FPS'
  function setPC(next: PC) {
    setPCs(previous=>({...previous,[mode]:next}))
    save('mpj-pc-'+mode,next)
  }
  function openSection(id:string) { document.getElementById(id)?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}) }
  function start(next:Mode) {
    setMode(next)
    setCompare(false)
    setOnlyMatches(false)
    setSubmitted(false)
    openSection('simulator')
  }
  function selectGame(next:Game) {
    setGameId(next.id)
    history.replaceState(null,'','#'+next.id)
    openSection('simulator')
  }
  function drawPC(value:PC, change:(next:PC)=>void) {
    return <>
      <Select icon={<Cpu size={15}/>} label={t('Processador','Processor')} value={value.cpu} change={cpu=>change({...value,cpu:cpu as CPU|''})}>
        <option value="">{t('Selecione o processador','Select a processor')}</option>
        {Object.keys(CPUs).sort().map(name=><option key={name}>{name}</option>)}
      </Select>
      <Select icon={<Layers3 size={15}/>} label={t('Placa de vídeo','Graphics card')} value={value.gpu} change={gpu=>change({...value,gpu:gpu as GPU|''})}>
        <option value="">{t('Selecione a placa de vídeo','Select a graphics card')}</option>
        {Object.keys(GPUs).sort().map(name=><option key={name}>{name}</option>)}
      </Select>
      <div className="pair">
        <Select icon={<MemoryStick size={15}/>} label="RAM" value={value.ram} change={ram=>change({...value,ram:Number(ram)})}>
          <option value={0}>—</option>{[4,8,12,16,24,32,48,64].map(ram=><option key={ram} value={ram}>{ram} GB</option>)}
        </Select>
        <Select icon={<HardDrive size={15}/>} label={t('Disco','Drive')} value={value.drive} change={drive=>change({...value,drive:drive as PC['drive']})}>
          <option value="">{t('Opcional','Optional')}</option><option value="ssd">SSD</option><option value="hdd">HDD</option>
        </Select>
      </div>
    </>
  }

  const issues = (['gpu','cpu','ram','drive'] as const).filter(part=>result.checks[part]==='fail')
  const partNames = {cpu:t('Processador','Processor'),gpu:t('Placa de vídeo','Graphics card'),ram:'RAM',drive:t('Armazenamento','Storage')}
  const suggestions = {
    cpu:result.requirements.cpu.join(' / '),
    gpu:result.requirements.gpu.join(' / '),
    ram:result.requirements.ram+' GB',
    drive:'SSD',
  }
  const filtered = games.filter(item=>item.name.toLowerCase().includes(query.trim().toLowerCase()) && (!onlyMatches || analyze(item,pc,target).verdict==='aligned'))
  const comparison = analyze(game,upgrade,target)
  return <MotionConfig reducedMotion="user">
    <header className="header"><div className="wrap top">
      <a className="brand" href="#" aria-label="Meu PC em Jogo"><span className="logo"><Gamepad2 size={23}/></span><span>Meu PC<span className="accent"> em Jogo</span></span></a>
      <nav aria-label={t('Navegação principal','Main navigation')}><a href="#simulator">{t('Simulador','Simulator')}</a><a href="#catalog">{t('Jogos','Games')}</a><a href="#method">{t('Metodologia','Methodology')}</a></nav>
      <button type="button" className="language" onClick={()=>{const next=language==='pt'?'en':'pt';setLanguage(next);save('mpj-language',next)}} aria-label={t('Mudar para inglês','Switch to Portuguese')}><Globe2 size={16}/>{language==='pt'?'PT':'EN'}<ChevronDown size={13}/></button>
    </div></header>
    <main className="wrap">
      <section className="hero">
        <div className="hero-copy">
          <p className="kicker"><Activity size={16}/>{t('SIMULADOR DE PC GAMER','PC GAMING SIMULATOR')}</p>
          <h1>{t('Seu PC','Can your PC')}<br/><em>{t('roda o jogo?','run it?')}</em></h1>
          <p>{t('Descubra o que seu PC roda, monte uma configuração e veja qual upgrade faz diferença para a sua meta.','See what your PC can run, plan a new build, and find out which upgrade helps you reach your target.')}</p>
          <div className="actions"><button className="primary" onClick={()=>start('check')}><Activity size={17}/>{t('Testar meu PC','Check my PC')}<ArrowRight size={17}/></button>
          <button className="secondary" onClick={()=>start('build')}><Plus size={19}/>{t('Montar um PC','Plan a build')}</button></div>
        </div>
        <div className="spotlight">
          <div className="hero-art" aria-hidden="true"></div>
          <div className="spotlight-body"><span><span className="dot"></span>{t('Jogo em destaque','Featured game')}</span><strong>Forza Horizon 6</strong>
            <p>{t('Compare perfis oficiais e veja o que sua configuração precisa.','Compare official presets and see what your setup needs.')}</p>
            <button onClick={()=>selectGame(games[0])}>{t('Analisar jogo','Check this game')}<ArrowUpRight size={15}/></button>
          </div>
        </div>
      </section>
      <section id="simulator" className="section">
        <div className="section-head"><div><p className="kicker"><Monitor size={15}/>{t('SIMULADOR','SIMULATOR')}</p><h2>{t('Configure seu PC','Configure your PC')}</h2></div>
          <div className="switch" role="group" aria-label={t('Modo do simulador','Simulator mode')}>{pcKeys.map(key=><button type="button" key={key} aria-pressed={mode===key} onClick={()=>start(key)}>{key==='check'?t('Meu PC','My PC'):t('Nova montagem','New build')}</button>)}</div></div>
        <div className="workspace">
          <form className="panel form" onSubmit={event=>{event.preventDefault();setSubmitted(true);if(complete)openSection('result')}}>
            <div className="panel-title"><span className="tile"><Cpu size={18}/></span><h3>{mode==='check'?t('Suas peças','Your parts'):t('Peças da montagem','Build parts')}</h3><button className="text-button" type="button" onClick={()=>setPC(examplePC)}>{t('Usar exemplo','Load example')}</button></div>
            {drawPC(pc,setPC)}
            {submitted&&!complete&&<p className="warning" role="status">{t('Selecione processador, placa de vídeo e RAM.','Select a processor, graphics card, and RAM.')}</p>}
            <button className="primary form-button" type="submit"><Activity size={17}/>{t('Ver desempenho','Check performance')}<ArrowRight size={17}/></button>
          </form>
          <div className="panel result" id="result">
            <div className="panel-title"><span className="tile"><Gamepad2 size={18}/></span><h3>{t('Meta de desempenho','Performance target')}</h3></div>
            <Select label={t('Jogo','Game')} value={game.id} change={id=>{setGameId(id);history.replaceState(null,'','#'+id)}}>{games.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</Select>
            <div className="triple">
              <Select label={t('Resolução','Resolution')} value={target.resolution} change={resolution=>setTarget({...target,resolution:Number(resolution)})}>{[720,1080,1440,2160].map(item=><option key={item} value={item}>{item===2160?'4K':item+'p'}</option>)}</Select>
              <Select label={t('Qualidade','Quality')} value={target.quality} change={level=>setTarget({...target,quality:Number(level)})}>{quality.map((label,index)=><option key={label} value={index}>{label}</option>)}</Select>
              <Select label={t('FPS alvo','Target FPS')} value={target.fps} change={fps=>setTarget({...target,fps:Number(fps)})}>{[30,60,90,120,144].map(item=><option key={item}>{item}</option>)}</Select>
            </div>
            <motion.div className={'verdict '+result.verdict} key={game.id+result.verdict+profileLabel(target)} initial={{opacity:.6,y:4}} animate={{opacity:1,y:0}} transition={{duration:.23}} aria-live="polite">
              <span>{result.verdict==='aligned'?<Check size={18}/>:<CircleHelp size={18}/>}</span><div><strong>{headings[result.verdict]}</strong><p>{result.exact?t('Perfil oficial','Official profile'):result.profile?t('Referência oficial mais exigente','More demanding official reference'):t('Requisitos gerais disponíveis','General requirements available')}{result.profile?' · '+profileLabel(result.profile):''}</p></div>
            </motion.div>
            {complete&&<div className="result-detail">
              <ul className="checks">{(['cpu','gpu','ram','drive'] as const).filter(part=>part!=='drive'||game.ssd).map(part=><li key={part}><span>{partNames[part]}</span><span className={result.checks[part]}>{statusText[result.checks[part]]}</span></li>)}</ul>
              {result.alternative&&result.verdict!=='aligned'&&<button className="suggest" onClick={()=>setTarget({resolution:result.alternative!.resolution,quality:result.alternative!.quality,fps:result.alternative!.fps})}>{t('Testar uma meta mais leve','Try a lighter target')} · {profileLabel(result.alternative)} <ArrowRight size={15}/></button>}
              {issues.length>0&&<div className="upgrades"><h4>{result.exact?t('Peças para revisar nesta meta','Parts to review for this target'):result.profile?t('Peças abaixo da referência exibida','Parts below the displayed reference'):t('Peças para atender ao mínimo','Parts to reach the minimum')}</h4>{issues.map(part=><p key={part}><strong>{partNames[part]}</strong> · {suggestions[part]}</p>)}</div>}
              <p className="source-line">{game.space} GB · {game.ssd?t('SSD obrigatório','SSD required'):t('SSD não especificado','SSD not specified')} <a href={game.source} target="_blank" rel="noreferrer">{t('Fonte oficial','Official source')} <ArrowUpRight size={13}/></a></p>
              <button type="button" className="secondary compare-button" aria-expanded={compare} onClick={()=>{if(!compare)setUpgrade({...pc});setCompare(!compare)}}><ArrowLeftRight size={16}/>{compare?t('Fechar comparação','Close comparison'):t('Comparar outra configuração','Compare another setup')}</button>
            </div>}
          </div>
        </div>
        {compare&&complete&&<div className="panel comparison">
          <div className="panel-title"><span className="tile"><ArrowLeftRight size={18}/></span><h3>{t('Comparar upgrade ou montagem','Compare an upgrade or build')}</h3></div>
          <div className="comparison-fields">{drawPC(upgrade,setUpgrade)}</div>
          <div className="table-wrap"><table><thead><tr><th>{t('Jogo','Game')}</th><th>{t('Configuração atual','Current setup')}</th><th>{t('Nova configuração','New setup')}</th></tr></thead><tbody>{games.map(item=><tr key={item.id}><th scope="row">{item.name}</th><td>{headings[analyze(item,pc,target).verdict]}</td><td className={analyze(item,upgrade,target).verdict==='aligned'?'pass':''}>{headings[item.id===game.id?comparison.verdict:analyze(item,upgrade,target).verdict]}</td></tr>)}</tbody></table></div>
        </div>}
      </section>
      <section id="catalog" className="section catalog">
        <div className="section-head"><div><p className="kicker"><Gamepad2 size={15}/>{t('CATÁLOGO','CATALOG')}</p><h2>{t('Encontre seu próximo jogo','Find your next game')}</h2></div>
          <div className="search-box"><Search size={17}/><input type="search" value={query} onChange={event=>setQuery(event.target.value)} aria-label={t('Buscar jogos','Search games')} placeholder={t('Buscar jogo','Search games')}/>{query&&<button aria-label={t('Limpar busca','Clear search')} onClick={()=>setQuery('')}><X size={16}/></button>}</div>
        </div>
        {complete&&<label className="filter"><input type="checkbox" checked={onlyMatches} onChange={event=>setOnlyMatches(event.target.checked)}/>{t('Só jogos que atingem a meta selecionada','Only games that match the selected target')}</label>}
        <div className="game-grid">{filtered.map(item=>{
          const gameResult=analyze(item,pc,target)
          return <button className="game-card" key={item.id} onClick={()=>selectGame(item)}>
            <div className={'card-media '+item.id}><img loading="lazy" src={item.image} alt="" onError={event=>{event.currentTarget.hidden=true}}/></div>
            <div className="game-info"><div><span>{item.genre[language==='pt'?0:1]} · {item.space} GB</span><strong>{item.name}</strong>{complete&&<small>{headings[gameResult.verdict]}</small>}</div><ArrowUpRight size={19}/></div>
          </button>
        })}</div>
        {filtered.length===0&&<p>{t('Nenhum jogo encontrado com esses filtros.','No games match these filters.')}</p>}
      </section>
      <section id="method" className="panel method"><span className="tile"><CircleHelp size={19}/></span><div><h2>{t('Como calculamos','How it works')}</h2>
        <p>{t('A análise cruza requisitos publicados pelos estúdios com faixas aproximadas de hardware. Um perfil oficial descreve a meta do estúdio. A partida real também depende de drivers, refrigeração e outras configurações. As comparações usam o preset padrão, sem opções separadas para ray tracing ou upscaling.','The checker combines publisher requirements with approximate hardware tiers. An official profile represents the studio’s target. Actual gameplay also depends on drivers, cooling, and other settings. Comparisons use standard presets with no separate ray tracing or upscaling controls.')}</p>
        <p>{t('Modelos de notebook e vídeo integrado sem dados comparáveis aparecem como insuficientes. Esta versão compara o desempenho e requisitos de armazenamento. Confira a compatibilidade física e elétrica das peças antes de comprar.','Laptop and integrated models without comparable data are marked as insufficient. This version checks performance and storage requirements. Check physical and electrical compatibility before buying parts.')}</p></div></section>
    </main>
    <footer className="wrap footer"><a className="brand" href="#"><span className="logo"><Gamepad2 size={19}/></span>Meu PC em Jogo</a><span>{t('Suas configurações são salvas neste navegador.','Your setups are saved in this browser.')}</span><a href="https://github.com/sauloz20/meu-pc-em-jogo" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={14}/></a></footer>
  </MotionConfig>
}


