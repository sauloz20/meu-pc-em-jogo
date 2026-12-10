import { useEffect, useState } from 'react'
import { Activity, ArrowRight, ArrowUpRight, CircleHelp, SlidersHorizontal, Wrench } from 'lucide-react'
import { CPUs, GPUs, games, type Game, type PC, type Target } from './data'
import { analyze, lighterProfiles, sameTarget } from './engine'
import { optionsForGame } from './plans'
import type { Build } from './platform'
import { ramChoices, read, resolutions, save } from './session'
import { partLabels, qualities, resolutionText, targetLabel, type Translate } from './ui'

export function PlayAdvice({t,game,pc,target,apply,compare}: {
  t:Translate;game:Game;pc:PC;target:Target;apply:(target:Target)=>void;compare:(pc:PC)=>void
}) {
  const result = analyze(game,pc,target)
  const choices = lighterProfiles(game,pc,target)
  const build = 'boardId' in pc ? pc as Build : undefined
  const upgrades = optionsForGame(game,pc,target,games,build)
  const parts = partLabels(t)

  return <div className="play-advice">
    <details className="quick-details">
      <summary><SlidersHorizontal size={16}/><strong>{t('Ver ajustes para meu PC','See settings for my PC')}</strong></summary>
      <div className="target-options-body">
        {result.verdict==='aligned'&&<p className="subtle">{t('O PC já atende a um perfil oficial para esta meta.','Your PC already meets an official profile for this target.')}</p>}
        {choices.map(profile=><button className="secondary" key={targetLabel(t,profile)} onClick={()=>apply({resolution:profile.resolution,quality:profile.quality,fps:profile.fps})}>
          {t('Testar','Check')} {targetLabel(t,profile)} <ArrowRight size={15}/>
        </button>)}
        {result.verdict!=='aligned'&&!choices.length&&<p className="subtle">{t('Ainda não há um perfil mais leve confirmado para estas peças. No jogo, experimente baixar o preset e confira o FPS antes de trocar peças.','There is no confirmed lighter profile for these parts yet. In the game, try a lower preset and check FPS before replacing hardware.')}</p>}
        {game.profiles.length>0&&<details className="quick-details">
          <summary><strong>{t('Ver todos os perfis publicados','View all published profiles')}</strong></summary>
          <div className="target-options-body">
            {game.profiles.map(profile=><button type="button" className="secondary" key={targetLabel(t,profile)} aria-pressed={sameTarget(profile,target)}
              onClick={()=>apply({resolution:profile.resolution,quality:profile.quality,fps:profile.fps})}>{targetLabel(t,profile)}</button>)}
            <a className="external" href={game.source} target="_blank" rel="noreferrer">{t('Ficha oficial dos perfis','Official profile specs')} <ArrowUpRight size={14}/></a>
          </div>
        </details>}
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

const benchmarkQualities = ['Low','Medium','High','Ultra']
type Benchmark = {game:string;cpu:string;gpu:string;ram:number;drive:'ssd'|'hdd';resolution:number;quality:string;fps:number;
  method:string;version:string;evidence:string;link?:string}
const repository = 'https://github.com/sauloz20/meu-pc-em-jogo'
const benchmarkAPI = 'https://api.github.com/repos/sauloz20/meu-pc-em-jogo/issues?state=all&labels=benchmark-reviewed&per_page=50'

function evidenceURL(value:string) {
  try {return new URL(value).protocol==='https:'} catch {return false}
}

function reviewedReports(payload:unknown):Benchmark[] {
  if(!Array.isArray(payload)) return []
  return payload.flatMap(issue=>{
    if(!issue || issue.pull_request || !Number.isInteger(issue.number) || typeof issue.body!=='string') return []
    const source = issue.body.split('```json')[1]?.split('```')[0]
    if(!source) return []
    try {
      const item = JSON.parse(source) as Benchmark
      if(!games.some(game=>game.id===item.game)||typeof item.cpu!=='string'||!Object.hasOwn(CPUs,item.cpu)||
        typeof item.gpu!=='string'||!Object.hasOwn(GPUs,item.gpu)||!ramChoices.includes(item.ram)||
        (item.drive!=='ssd'&&item.drive!=='hdd')||!benchmarkQualities.includes(item.quality)||!resolutions.includes(item.resolution)||
        typeof item.method!=='string'||!item.method.trim()||typeof item.version!=='string'||!item.version.trim()||
        typeof item.evidence!=='string'||!evidenceURL(item.evidence)||!Number.isFinite(item.fps)||item.fps<=0||item.fps>1000) return []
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
  const [version,setVersion] = useState('')
  const [evidence,setEvidence] = useState('')
  const [valid,setValid] = useState(false)

  useEffect(()=>{
    if(!visible||load==='ready') return
    const controller=new AbortController()
    setLoad('loading')
    fetch(benchmarkAPI,{signal:controller.signal}).then(response=>{
      if(!response.ok) throw new Error('Benchmark feed unavailable')
      return response.json()
    }).then(payload=>{setItems(reviewedReports(payload));setLoad('ready')})
      .catch(()=>{if(!controller.signal.aborted)setLoad('error')})
    return ()=>controller.abort()
  },[visible])

  const comparable = (item:Benchmark) => item.cpu===pc.cpu && item.gpu===pc.gpu && item.ram===pc.ram && item.drive===pc.drive &&
    item.resolution===target.resolution && item.quality===benchmarkQualities[target.quality]
  const examples = items.filter(item=>item.game===game.id).sort((a,b)=>Number(comparable(b))-Number(comparable(a)))
  return <details className="quick-details benchmark-panel" onToggle={event=>setVisible(event.currentTarget.open)}>
    <summary><Activity size={16}/><strong>{t('Benchmarks da comunidade','Community benchmarks')}</strong></summary>
    <div className="target-options-body">
      <p className="subtle">{t('FPS medido por jogadores nas condições descritas. A comparação oficial usa os requisitos do estúdio.','FPS measured by players under the stated conditions. The official comparison uses publisher requirements.')}</p>
      {load==='loading'&&<p role="status">{t('Carregando testes…','Loading reports…')}</p>}
      {load==='error'&&<p>{t('Os testes não carregaram agora. Você ainda pode enviar um resultado.','Reports could not load. You can still submit a result.')}</p>}
      {load==='ready'&&!examples.length&&<p>{t('Ainda não há testes aprovados para este jogo.','There are no reviewed reports for this game yet.')}</p>}
      {examples.map(item=><article className="benchmark-item" key={item.link}>
        <strong>{t('Média medida','Measured average')} · {item.fps} FPS · {item.resolution}p · {item.quality}</strong>
        <p>{comparable(item)?t('Coincide com as peças e os ajustes informados','Matches the entered parts and settings'):t('Peças ou ajustes diferentes dos selecionados','Different parts or settings')}</p>
        <p>{item.cpu} · {item.gpu} · {item.ram} GB · {item.drive.toUpperCase()}</p>
        <p>{t('Versão do jogo','Game version')} · {item.version}</p><p>{item.method}</p>
        <a className="external" href={item.evidence} target="_blank" rel="noreferrer">{t('Ver evidência','View evidence')} <ArrowUpRight size={14}/></a>{' '}
        <a className="external" href={item.link} target="_blank" rel="noreferrer">{t('Ver teste publicado','View published report')} <ArrowUpRight size={14}/></a>
      </article>)}
      <form className="bench-form" onSubmit={event=>{
        event.preventDefault()
        if(!pc.cpu||!pc.gpu||!pc.ram||!pc.drive||!method.trim()||!version.trim()||!evidenceURL(evidence.trim())||
          !Number.isFinite(Number(fps))||Number(fps)<=0||Number(fps)>1000) {setValid(true);return}
        const data:Benchmark={game:game.id,cpu:pc.cpu,gpu:pc.gpu,ram:pc.ram,drive:pc.drive,resolution:target.resolution,
          quality:benchmarkQualities[target.quality],fps:Number(fps),method:method.trim(),version:version.trim(),evidence:evidence.trim()}
        const body=['Benchmark submitted for review. Please leave the data below unchanged.','','```json',JSON.stringify(data,null,2),'```'].join('\n')
        const url = repository+'/issues/new?'+new URLSearchParams({title:'[Benchmark] '+game.name,body})
        window.open(url,'_blank','noopener,noreferrer')
      }}>
        <p>{t('Configuração do teste','Test settings')} · {resolutionText(target.resolution)} · {qualities(t)[target.quality]}</p>
        <label className="plain-field">{t('FPS médio medido','Measured average FPS')}<input type="number" min="1" max="1000" step="0.1" required value={fps}
          onChange={event=>{setFPS(event.target.value);save('mpj-benchmark-'+game.id+'-fps',event.target.value)}}/></label>
        <label className="plain-field">{t('Versão do jogo','Game version')}<input required maxLength={80} value={version} onChange={event=>setVersion(event.target.value)}/></label>
        <label className="plain-field">{t('Link da evidência (HTTPS)','Evidence link (HTTPS)')}<input required type="url" maxLength={500} value={evidence} onChange={event=>setEvidence(event.target.value)}/></label>
        <label className="plain-field">{t('Como mediu?','How did you measure it?')}
          <textarea required maxLength={600} value={method} placeholder={t('Informe a cena, a duração e se usou ray tracing, upscaling ou geração de quadros.','Include the scene, duration, and whether ray tracing, upscaling, or frame generation were used.')}
            onChange={event=>{setMethod(event.target.value);save('mpj-benchmark-'+game.id+'-method',event.target.value)}}/></label>
        {valid&&<p className="subtle" role="status">{t('Confira as peças, o disco, a versão do jogo e o link HTTPS da evidência.','Check the parts, drive, game version and HTTPS evidence link.')}</p>}
        <button className="secondary" type="submit">{t('Revisar envio no GitHub','Review submission on GitHub')} <ArrowUpRight size={15}/></button>
        <p className="subtle"><CircleHelp size={14}/> {t('Um responsável revisa o teste antes de ele aparecer aqui. O envio usa uma conta do GitHub.','A maintainer reviews the test before it appears here. Submission requires a GitHub account.')}</p>
      </form>
    </div>
  </details>
}
