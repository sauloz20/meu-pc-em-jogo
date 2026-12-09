import { useEffect, useState } from 'react'
import { Activity, ArrowRight, ArrowUpRight, CircleHelp, SlidersHorizontal, Wrench } from 'lucide-react'
import { games, type Game, type PC, type Target } from './data'
import { analyze, assess } from './engine'
import { optionsForGame } from './plans'
import type { Build } from './platform'
import { read, save } from './session'
import { partLabels, targetLabel, type Translate } from './ui'

export function PlayAdvice({t,game,pc,target,apply,compare}: {
  t:Translate;game:Game;pc:PC;target:Target;apply:(target:Target)=>void;compare:(pc:PC)=>void
}) {
  const result = analyze(game,pc,target)
  const choices = game.profiles.filter(profile=>
    profile.resolution<=target.resolution && profile.quality<=target.quality && profile.fps<=target.fps &&
    (profile.resolution!==target.resolution || profile.quality!==target.quality || profile.fps!==target.fps) &&
    Object.values(assess(game,pc,profile.requirements)).every(status=>status==='pass'))
    .sort((a,b)=>b.resolution-a.resolution||b.quality-a.quality||b.fps-a.fps)
  const build = 'boardId' in pc ? pc as Build : undefined
  const upgrades = optionsForGame(game,pc,target,games,build)
  const parts = partLabels(t)

  return <div className="play-advice">
    <details className="quick-details">
      <summary><SlidersHorizontal size={16}/><strong>{t('Melhor configuração sem gastar','Better settings without spending')}</strong></summary>
      <div className="target-options-body">
        {result.verdict==='aligned'&&<p className="subtle">{t('O PC já atende a um perfil oficial para esta meta.','Your PC already meets an official profile for this target.')}</p>}
        {choices.map(profile=><button className="secondary" key={targetLabel(t,profile)} onClick={()=>apply({resolution:profile.resolution,quality:profile.quality,fps:profile.fps})}>
          {t('Testar','Check')} {targetLabel(t,profile)} <ArrowRight size={15}/>
        </button>)}
        {result.verdict!=='aligned'&&!choices.length&&<p className="subtle">{t('Ainda não há um perfil mais leve confirmado para estas peças. No jogo, experimente baixar o preset e confira o FPS antes de trocar peças.','There is no confirmed lighter profile for these parts yet. In the game, try a lower preset and check FPS before replacing hardware.')}</p>}
      </div>
    </details>
    <details className="quick-details">
      <summary><Wrench size={16}/><strong>{t('Qual peça devo trocar primeiro?','Which part should I replace first?')}</strong></summary>
      <div className="target-options-body">
        {result.verdict==='aligned'&&<p className="subtle">{t('Para esta meta, as peças atuais atendem ao perfil analisado.','For this target, your current parts match the profile checked.')}</p>}
        {result.verdict!=='aligned'&&!upgrades.length&&<p className="subtle">{t('Os dados disponíveis ainda não apontam uma troca específica com resultado confiável.','The available data does not establish a reliable specific upgrade yet.')}</p>}
        {upgrades.length>0&&<p className="subtle">{t('Cada opção troca apenas uma peça. Outras podem continuar abaixo do perfil. Confira a placa-mãe e a fonte antes da compra.','Each option changes one part. Others may still fall short of the profile. Check your motherboard and power supply before buying.')}</p>}
        <ul className="upgrade-options">{upgrades.slice(0,5).map(option=><li key={option.part+option.partLabel}>
          <div><strong>{parts[option.part]} · {option.partLabel}</strong><span>{option.meetsTarget?t('Atende ao perfil desta meta','Meets this target profile'):option.gains?t('Melhora a classificação em ','Improves the classification in ')+option.gains+t(' jogo(s)',' game(s)'):t('Resolve o requisito desta peça','Meets this part requirement')}</span></div>
          <button className="secondary" onClick={()=>compare(option.next)}>{t('Comparar','Compare')} <ArrowRight size={14}/></button>
        </li>)}</ul>
      </div>
    </details>
  </div>
}

type Benchmark = {game:string;cpu:string;gpu:string;ram:number;resolution:number;quality:string;fps:number;method:string;link?:string}
const repository = 'https://github.com/sauloz20/meu-pc-em-jogo'
const benchmarkAPI = 'https://api.github.com/repos/sauloz20/meu-pc-em-jogo/issues?state=all&labels=benchmark-reviewed&per_page=50'

function officialReports(payload:unknown):Benchmark[] {
  if(!Array.isArray(payload)) return []
  return payload.flatMap(issue=>{
    if(!issue || issue.pull_request || !Number.isInteger(issue.number) || typeof issue.body!=='string') return []
    const source = issue.body.split('```json')[1]?.split('```')[0]
    if(!source) return []
    try {
      const item = JSON.parse(source) as Benchmark
      if(typeof item.game!=='string'||typeof item.cpu!=='string'||typeof item.gpu!=='string'||typeof item.quality!=='string'||
        typeof item.method!=='string'||!Number.isFinite(item.ram)||item.ram<=0||!Number.isFinite(item.fps)||item.fps<=0||item.fps>1000||
        ![720,1080,1440,2160].includes(item.resolution)) return []
      return [{...item,link:repository+'/issues/'+issue.number}]
    } catch { return [] }
  })
}

export function Benchmarks({t,game,pc,target}: {t:Translate;game:Game;pc:PC;target:Target}) {
  const [visible,setVisible] = useState(false)
  const [items,setItems] = useState<Benchmark[]>([])
  const [load,setLoad] = useState<'idle'|'loading'|'ready'|'error'>('idle')
  const [fps,setFPS] = useState(()=>read('mpj-benchmark-'+game.id+'-fps',''))
  const [method,setMethod] = useState(()=>read('mpj-benchmark-'+game.id+'-method',''))
  const [valid,setValid] = useState(false)

  useEffect(()=>{
    if(!visible||load==='ready') return
    const controller=new AbortController()
    setLoad('loading')
    fetch(benchmarkAPI,{signal:controller.signal}).then(response=>{
      if(!response.ok) throw new Error('Benchmark feed unavailable')
      return response.json()
    }).then(payload=>{setItems(officialReports(payload));setLoad('ready')})
      .catch(()=>{if(!controller.signal.aborted)setLoad('error')})
    return ()=>controller.abort()
  },[visible])

  const examples = items.filter(item=>item.game===game.id).sort((a,b)=>
    Number(b.cpu===pc.cpu)+Number(b.gpu===pc.gpu)-Number(a.cpu===pc.cpu)-Number(a.gpu===pc.gpu))
  return <details className="quick-details benchmark-panel" onToggle={event=>setVisible(event.currentTarget.open)}>
    <summary><Activity size={16}/><strong>{t('Benchmarks da comunidade','Community benchmarks')}</strong></summary>
    <div className="target-options-body">
      {load==='loading'&&<p role="status">{t('Carregando testes…','Loading reports…')}</p>}
      {load==='error'&&<p>{t('Os testes não carregaram agora. Você ainda pode enviar um resultado.','Reports could not load. You can still submit a result.')}</p>}
      {load==='ready'&&!examples.length&&<p>{t('Ainda não há testes aprovados para este jogo.','There are no reviewed reports for this game yet.')}</p>}
      {examples.map(item=><article className="benchmark-item" key={item.link}>
        <strong>{item.fps} FPS · {item.resolution}p · {item.quality}</strong>
        <p>{item.cpu} · {item.gpu} · {item.ram} GB</p><p>{item.method}</p>
        <a className="external" href={item.link} target="_blank" rel="noreferrer">{t('Ver teste publicado','View published report')} <ArrowUpRight size={14}/></a>
      </article>)}
      <form className="bench-form" onSubmit={event=>{
        event.preventDefault()
        if(!pc.cpu||!pc.gpu||!pc.ram||!method.trim()||!Number.isFinite(Number(fps))||Number(fps)<=0||Number(fps)>1000) {setValid(true);return}
        const data:Benchmark={game:game.id,cpu:pc.cpu,gpu:pc.gpu,ram:pc.ram,resolution:target.resolution,
          quality:['Low','Medium','High','Ultra'][target.quality],fps:Number(fps),method:method.trim()}
        const body=['Benchmark submitted for review. Please leave the data below unchanged.','','```json',JSON.stringify(data,null,2),'```'].join('\n')
        const url = repository+'/issues/new?'+new URLSearchParams({title:'[Benchmark] '+game.name,body})
        window.open(url,'_blank','noopener,noreferrer')
      }}>
        <p>{t('Enviar teste com as peças e a meta selecionadas','Submit a test with the selected parts and target')} · {targetLabel(t,target)}</p>
        <label className="plain-field">{t('FPS médio medido','Measured average FPS')}<input type="number" min="1" max="1000" step="0.1" required value={fps}
          onChange={event=>{setFPS(event.target.value);save('mpj-benchmark-'+game.id+'-fps',event.target.value)}}/></label>
        <label className="plain-field">{t('Como mediu? Inclua a cena e, se tiver, um link da evidência.','How did you measure it? Include the scene and an evidence link if available.')}
          <textarea required maxLength={600} value={method} onChange={event=>{setMethod(event.target.value);save('mpj-benchmark-'+game.id+'-method',event.target.value)}}/></label>
        {valid&&<p className="subtle" role="status">{t('Preencha as peças, o FPS medido e as condições do teste.','Enter your parts, measured FPS, and test conditions.')}</p>}
        <button className="secondary" type="submit">{t('Revisar envio no GitHub','Review submission on GitHub')} <ArrowUpRight size={15}/></button>
        <p className="subtle"><CircleHelp size={14}/> {t('Um responsável revisa o teste antes de ele aparecer aqui. O envio usa uma conta do GitHub.','A maintainer reviews the test before it appears here. Submission requires a GitHub account.')}</p>
      </form>
    </div>
  </details>
}
