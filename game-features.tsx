import { useEffect, useState } from 'react'
import { Activity, ArrowRight, ArrowUpRight, CircleHelp, SlidersHorizontal, Wrench } from 'lucide-react'
import { games, type Game, type PC, type Target } from './data'
import { analyze, lighterProfiles } from './engine'
import { optionsForGame } from './plans'
import type { Build } from './platform'
import { read, save } from './session'
import { memoryLabel, partLabels, qualities, resolutionText, Select, targetLabel, type Translate } from './ui'
import { benchmarkQualities, benchmarkRequestDetails, evidenceURL, loadReviewedReports, upscalingModes, type Benchmark, type Upscaling } from './benchmarks'
import { submissionsAvailable, useSiteSubmission } from './site-submission'
import { measuredLoading, measuredUpgrade, rankPublicMeasurements, type PublicBenchmark } from './public-benchmarks'
import { compareBenchmarkPart, matchesBenchmarkSetup, rankBenchmarkRigs } from './benchmark-match'

export function PlayAdvice({t,game,pc,target,apply,compare}: {
  t:Translate;game:Game;pc:PC;target:Target;apply:(target:Target)=>void;compare:(pc:PC)=>void
}) {
  const result = analyze(game,pc,target)
  const choices = lighterProfiles(game,pc,target)
  const build = 'boardId' in pc ? pc as Build : undefined
  const upgrades = optionsForGame(game,pc,target,games,build)
  const parts = partLabels(t)
  const measured = measuredUpgrade(game.id,pc,target)
  const loading = measuredLoading(game.id)
  const lang = t('pt','en')==='pt'?0:1
  const number = new Intl.NumberFormat(t('pt-BR','en'),{maximumFractionDigits:2})

  return <div className="play-advice">
    <section className="benchmark-reference" aria-labelledby="measured-upgrade-heading">
      <h3 id="measured-upgrade-heading">{t('O que mudou nos testes','What changed in the tests')}</h3>
      {measured?<div className="benchmark-item">
        <strong>{t('Troca medida em uma bancada de referência','Measured swap on a reference test bench')}</strong>
        <p>{measured.before[measured.part]} → {measured.after[measured.part]} · {number.format(measured.before.fps)} → {number.format(measured.after.fps)} FPS ({'+'+number.format(100*(measured.after.fps/measured.before.fps-1))}%)</p>
        <p>{benchmarkResolution(t,measured.before)} · {benchmarkPreset(t,measured.before)} · {measured.before.cpu} / {measured.before.gpu} · {measured.before.ram}</p>
        <a className="external" href={measured.before.source.url} target="_blank" rel="noreferrer">{measured.before.source.name} <ArrowUpRight size={14}/></a>
      </div>:<p>{t('Ainda faltam dois testes com os mesmos ajustes e apenas uma peça diferente para medir o ganho de um upgrade.','Measuring an upgrade gain requires two tests with the same settings and just one component changed.')}</p>}
      {loading&&<div className="benchmark-item">
        <strong>{t('Tempo de carregamento em SSD e HD','SSD and HDD loading times')}</strong>
        <p>SSD {loading.ssd} s · HD {loading.hdd} s · {t((loading.hdd-loading.ssd)+' s a menos no SSD',(loading.hdd-loading.ssd)+' s less on SSD')} · {loading.scene[lang]}</p>
        <p>{t('WD Black SN770 (SSD) e Seagate BarraCuda (HD), no mesmo teste.','WD Black SN770 (SSD) and Seagate BarraCuda (HDD), in the same test.')}</p>
        <a className="external" href={loading.source} target="_blank" rel="noreferrer">PCWorld <ArrowUpRight size={14}/></a>
      </div>}
    </section>
    <details className="quick-details">
      <summary><SlidersHorizontal size={16}/><strong>{t('Ver ajustes para meu PC','See settings for my PC')}</strong></summary>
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

function benchmarkPreset(t:Translate,item:PublicBenchmark) {
  const preset = item.presetLabel?.[t('pt','en')==='pt'?0:1] ??
    (item.quality===undefined?t('Preset não informado','Preset not reported'):qualities(t)[item.quality])
  return item.customPreset?preset+' ('+t('ajustes manuais','custom settings')+')':preset
}

function benchmarkResolution(t:Translate,item:PublicBenchmark) {
  return item.resolution?resolutionText(item.resolution):t('Resolução não informada','Resolution not reported')
}

function BenchmarkRequest({t,game,pc,target}:{t:Translate;game:Game;pc:PC;target:Target}) {
  const {send,message,sending} = useSiteSubmission(t)
  return <div>
    <button type="button" className="secondary" disabled={!submissionsAvailable||sending}
      onClick={()=>void send(benchmarkRequestDetails(game,pc,target))}>
      {t('Solicitar teste desta configuração','Request a test for this setup')}
    </button>
    <p className="subtle">{t('O pedido envia ao Formspree o jogo, as peças selecionadas e sua meta de FPS.','The request sends the game, selected parts, and FPS target to Formspree.')}</p>
    {message&&<p role="status">{message}</p>}
  </div>
}

export function BenchmarkReference({t,game,pc,target,openTests}: {
  t:Translate;game:Game;pc:PC;target:Target;openTests:(submit?:boolean)=>void
}) {
  const ranked = rankPublicMeasurements(game.id,pc,target)
  const reference = ranked[0]
  const contribute = <div className="panel-actions">
    <BenchmarkRequest t={t} game={game} pc={pc} target={target}/>
    <button className="secondary" type="button" onClick={()=>openTests(true)}>{t('Enviar meu resultado','Submit my result')} <ArrowRight size={15}/></button>
  </div>
  const open = <button className="secondary" type="button" onClick={()=>openTests()}>{t('Abrir testes de FPS','Open FPS tests')} <ArrowRight size={15}/></button>
  if(!reference) return <section className="benchmark-reference" aria-labelledby="benchmark-reference-title">
    <h3 id="benchmark-reference-title">{t('FPS ainda sem medição no catálogo','No FPS measurement in the catalog yet')}</h3>
    {game.id==='bongo-cat'&&<p>{t('O Bongo Cat tem limites configuráveis de 15, 30 ou 60 FPS. Esses valores são opções do aplicativo.','Bongo Cat has configurable 15, 30, and 60 FPS caps. These are app settings.')}{' '}
      <a className="external" href="https://teemo.dev/game-design/bongo-cat/wiki/features/performance-settings/" target="_blank" rel="noreferrer">{t('Ver opções de renderização','See rendering settings')} <ArrowUpRight size={14}/></a>
    </p>}
    <p>{t('Confira os requisitos oficiais abaixo. A aba Testes de FPS reúne evidências e envios da comunidade.','See the official requirements below. The FPS tests tab collects evidence and community submissions.')}</p>
    <div className="panel-actions">{open}</div>
    {contribute}
  </section>

  const exact = matchesBenchmarkSetup(reference,pc,target)
  const number = new Intl.NumberFormat(t('pt-BR','en'),{maximumFractionDigits:2})
  const incomplete = !reference.resolution || reference.quality===undefined || !reference.ramGB || !reference.drive
  const confidence = exact?t('Peças e preset coincidem','Matching parts and preset'):
    incomplete?t('Referência com dados faltando','Reference with missing details'):t('Configuração de referência','Reference setup')
  const alternates = ranked.filter(row=>row.resolution===target.resolution&&row.quality!==undefined&&!row.customPreset)
  const bestAtTarget = alternates.find(row=>row.quality===target.quality)
  const lighter = alternates.find(row=>row.quality!==undefined&&row.quality<target.quality)
  const examples = [bestAtTarget,lighter].filter((row):row is PublicBenchmark=>Boolean(row))
  const comparisonText = (kind:'cpu'|'gpu') => {
    const comparison = compareBenchmarkPart(kind,reference[kind],pc[kind])
    if(!reference[kind]) return t('Modelo do teste não informado.','Test model not reported.')
    if(comparison?.sameModel) return t('Mesmo modelo selecionado.','Same model as your selection.')
    if(comparison?.difference===undefined||comparison.metric==='cores') return t('Modelos diferentes, sem índice de desempenho comparável.','Different models with no comparable performance index.')
    const metric = comparison.metric==='cinebench-r23'?'Cinebench R23 multi-core':
      kind==='cpu'?t('índice de CPU','CPU index'):t('índice de rasterização da GPU','GPU rasterization index')
    const percent = number.format(Math.abs(comparison.difference))+'%'
    const difference = comparison.difference===0?t('Mesmo resultado que a sua peça','Same result as your component'):
      comparison.difference>0?t(percent+' acima da sua peça',percent+' above your component'):
        t(percent+' abaixo da sua peça',percent+' below your component')
    return difference+' · '+metric
  }
  const ramDelta = reference.ramGB ? reference.ramGB-pc.ram : undefined
  const ramText = ramDelta===undefined?t('Quantidade de RAM do teste não informada.','Test RAM capacity not reported.'):
    ramDelta===0?t('Mesma capacidade.','Same capacity.'):
      Math.abs(ramDelta)+' GB '+(ramDelta>0?t('a mais de capacidade.','more capacity.'):t('a menos de capacidade.','less capacity.'))
  const driveText = !pc.drive?t('Tipo do seu disco não informado.','Your drive type was not provided.'):
    !reference.drive?t('Tipo de disco do teste não informado.','Test drive type not reported.'):
      reference.drive===pc.drive?t('Mesmo tipo de disco.','Same drive type.'):
        t('Tipo de disco diferente.','Different drive type.')
  const part = partLabels(t)
  const rows = [
    [part.cpu,pc.cpu,reference.cpu,comparisonText('cpu')],
    [part.gpu,pc.gpu,reference.gpuModel??reference.gpu,comparisonText('gpu')],
    [part.ram,memoryLabel(pc.ram),reference.ram,ramText],
    [part.drive,pc.drive.toUpperCase(),reference.drive?.toUpperCase(),driveText],
  ]
  return <section className="benchmark-reference" aria-labelledby="benchmark-reference-title">
    <h3 id="benchmark-reference-title">{exact?t('Teste com as peças e o preset selecionados','Test with the selected parts and preset'):t('Teste de FPS mais próximo no catálogo','Closest FPS test in the catalog')}</h3>
    {!exact&&<p>{t('Ainda falta um teste que corresponda a todas as suas peças e à meta de gráficos.','A test matching all your parts and graphics settings is still missing.')}</p>}
    <p className="benchmark-reference-score"><strong>{reference.approximate?'≈ ':''}{number.format(reference.fps)} FPS</strong> {reference.statistic==='median'?t('de mediana nos testes','median across tests'):t('médios no PC do teste','average on the test PC')} · {benchmarkResolution(t,reference)} · {benchmarkPreset(t,reference)} <span className="benchmark-confidence">{confidence}</span></p>
    {reference.low!==undefined&&<p>{number.format(reference.low)} FPS · 1% low · {t('ritmo dos quadros mais lentos do teste','frame rate of the slowest frames in the test')}</p>}
    <div className="benchmark-item">
      <strong>{t('Sua meta','Your target')} · {targetLabel(t,target)}</strong>
      {!bestAtTarget&&<p>{t('A meta segue sem confirmação. O catálogo ainda não tem um teste com essa resolução e esse preset documentados.','The target remains unconfirmed. The catalog has no test with this resolution and preset documented.')}</p>}
      {bestAtTarget&&!matchesBenchmarkSetup(bestAtTarget,pc,target)&&<p>{t('Há um teste com essa resolução e preset. A meta no seu PC segue sem confirmação.','There is a test with this resolution and preset. The target on your PC remains unconfirmed.')}</p>}
      {examples.map(row=><p key={row.quality}>
        {benchmarkPreset(t,row)} · {row.approximate?'≈ ':''}{number.format(row.fps)} FPS {row.statistic==='median'?t('de mediana','median'):t('médios','average')}
        {row.low===undefined?'':' · 1% low '+number.format(row.low)+' FPS'} · {row.cpu} / {row.gpu}{' '}
        {matchesBenchmarkSetup(row,pc,target)&&!row.approximate&&row.statistic===undefined&&
          <strong> · {row.fps>=target.fps?t('Média alcançou a meta no teste','Average reached the target in the test'):t('Média abaixo da meta no teste','Average fell short in the test')}</strong>}{' '}
        <a className="external" href={row.source.url} target="_blank" rel="noreferrer">{row.source.name} <ArrowUpRight size={14}/></a>
      </p>)}
    </div>
    <dl className="benchmark-reference-parts">
      {rows.map(([name,selected,tested,comparison])=><div key={name}><dt>{name}</dt><dd>
        <span>{t('Seu PC','Your PC')} · {selected||'—'}</span>
        <strong>{t('Teste','Test')} · {tested||'—'}</strong><span>{comparison}</span>
      </dd></div>)}
    </dl>
    <p>{t('Os percentuais comparam índices de hardware. O FPS foi medido com o conjunto de peças e os ajustes da fonte.','Percentages compare hardware indices. FPS was measured with the full rig and settings reported by the source.')}</p>
    <div className="panel-actions">
      {open}
      <a className="external" href={reference.source.url} target="_blank" rel="noreferrer">{reference.source.name} <ArrowUpRight size={15}/></a>
    </div>
    {contribute}
  </section>
}

function PublishedMeasurements({t,game,pc,target}: {t:Translate;game:Game;pc:PC;target:Target}) {
  const [showAll,setShowAll] = useState(false)
  const rows = rankPublicMeasurements(game.id,pc,target)
  if(!rows.length) return null
  const number = new Intl.NumberFormat(t('pt-BR','en'),{maximumFractionDigits:2})
  const date = new Intl.DateTimeFormat(t('pt-BR','en'),{dateStyle:'medium',timeZone:'UTC'})
  const formatSetting = (value:boolean|undefined) => value===undefined?t('Não informado','Not reported'):value?t('Ativado','On'):t('Desativado','Off')
  return <>
    <h5>{t('FPS em testes publicados','FPS in published tests')}</h5>
    <p className="subtle">{t('Cada média vale para o PC e as condições do teste. A lista prioriza sua placa de vídeo e resolução.','Each average applies to the test rig and conditions shown. Results prioritize your graphics card and resolution.')}</p>
    {rows.slice(0,showAll?rows.length:3).map(item=>{
      const differences = [
        pc.cpu && item.cpu!==pc.cpu && t('processador','CPU'),
        pc.gpu && item.gpu!==pc.gpu && t('placa de vídeo','graphics card'),
        pc.ram && item.ramGB && item.ramGB!==pc.ram && 'RAM',
        pc.drive && item.drive && item.drive!==pc.drive && t('disco','drive'),
        item.resolution!==undefined&&item.resolution!==target.resolution && t('resolução','resolution'),
        ((item.quality!==undefined&&item.quality!==target.quality)||item.customPreset) && 'preset',
      ].filter(Boolean)
      return <article className="benchmark-item" key={[item.source.name,item.cpu,item.gpu,item.resolution,item.quality].join('/')}>
        <strong>{item.approximate?'≈ ':''}{number.format(item.fps)} FPS {item.statistic==='median'?t('de mediana','median'):t('médios medidos','measured average')} · {benchmarkResolution(t,item)} · {benchmarkPreset(t,item)}</strong>
        {differences.length>0&&<p className="subtle">{t('Diferenças em relação à sua seleção','Differs from your selection')} · {differences.join(', ')}</p>}
        <p>{[item.cpu,item.gpuModel??item.gpu,item.ram,item.os].filter(Boolean).join(' · ')}</p>
        <dl className="benchmark-conditions">
          <div><dt>{t('Disco','Drive')}</dt><dd>{item.drive?.toUpperCase()??t('Não informado','Not reported')}</dd></div>
          <div><dt>Ray tracing</dt><dd>{formatSetting(item.rayTracing)}</dd></div>
          <div><dt>Upscaling</dt><dd>{item.native?t('Desativado','Off'):t('Não informado','Not reported')}</dd></div>
          <div><dt>{t('Geração de quadros','Frame generation')}</dt><dd>{formatSetting(item.frameGeneration)}</dd></div>
          {item.low!==undefined&&<div><dt>1% low</dt><dd>{number.format(item.low)} FPS</dd></div>}
        </dl>
        {item.source.method&&<p>{item.source.method[t('pt','en')==='pt'?0:1]}</p>}
        <a className="external" href={item.source.url} target="_blank" rel="noreferrer">{item.source.name} <ArrowUpRight size={14}/></a>
        {item.source.date&&<span> · {date.format(new Date(item.source.date))}</span>}
        {item.source.license&&<span> · <a className="external" href={item.source.license} target="_blank" rel="noreferrer">CC BY 4.0</a></span>}
      </article>
    })}
    {rows.length>3&&<button className="secondary" type="button" aria-expanded={showAll} onClick={()=>setShowAll(!showAll)}>
      {showAll?t('Mostrar menos testes','Show fewer results'):t('Mostrar todos os testes publicados','Show all published results')+' ('+rows.length+')'}
    </button>}
  </>
}

export function Benchmarks({t,game,pc,target,expanded}: {t:Translate;game:Game;pc:PC;target:Target;expanded:boolean}) {
  const [items,setItems] = useState<Awaited<ReturnType<typeof loadReviewedReports>>>([])
  const [load,setLoad] = useState<'idle'|'loading'|'ready'|'error'>('idle')
  const [fps,setFPS] = useState(()=>read('mpj-benchmark-'+game.id+'-fps',''))
  const [method,setMethod] = useState(()=>read('mpj-benchmark-'+game.id+'-method',''))
  const [version,setVersion] = useState('')
  const [evidence,setEvidence] = useState('')
  const [rayTracing,setRayTracing] = useState('')
  const [upscaling,setUpscaling] = useState<Upscaling|''>('')
  const [upscalingPreset,setUpscalingPreset] = useState('')
  const [frameGeneration,setFrameGeneration] = useState('')
  const [onlyMatches,setOnlyMatches] = useState(false)
  const [valid,setValid] = useState(false)
  const submission = useSiteSubmission(t)

  useEffect(()=>{
    if(!expanded||load==='ready') return
    const controller=new AbortController()
    setLoad('loading')
    loadReviewedReports(controller.signal).then(reports=>{
      if(!controller.signal.aborted){setItems(reports);setLoad('ready')}
    })
      .catch(()=>{if(!controller.signal.aborted)setLoad('error')})
    return ()=>controller.abort()
  },[expanded])

  const comparable = (item:Benchmark) => item.cpu===pc.cpu && item.gpu===pc.gpu && item.ram===pc.ram && item.drive===pc.drive &&
    item.resolution===target.resolution && item.quality===benchmarkQualities[target.quality]
  const examples = rankBenchmarkRigs(items.filter(item=>item.game===game.id).map(item=>({
    report:item, ...item, ramGB:item.ram, quality:benchmarkQualities.indexOf(item.quality),
  })),pc,target).map(item=>item.report)
  const matching=examples.filter(comparable)
  const shown=onlyMatches?matching:examples
  const onOff=(value:boolean|undefined)=>value===undefined?t('Não informado','Not reported'):value?t('Ativado','On'):t('Desativado','Off')
  return <section className="bench-report" aria-labelledby="bench-report-title">
    <h4 id="bench-report-title" tabIndex={-1}><Activity size={17}/>{t('Testes de FPS','FPS tests')}</h4>
    <div className="target-options-body">
      <PublishedMeasurements t={t} game={game} pc={pc} target={target}/>
      {game.id==='deadlock'&&<div className="benchmark-item">
        <strong>{t('Teste em vídeo com RTX 3060 de 12 GB','Video test with an RTX 3060 12 GB')}</strong>
        <p>{t('1080p · Ryzen 9 7950X3D · 32 GB de RAM · Versão preliminar de setembro de 2024.','1080p · Ryzen 9 7950X3D · 32 GB RAM · September 2024 playtest build.')}</p>
        <a className="external" href="https://www.youtube.com/watch?v=7UBNd2EoDNs" target="_blank" rel="noreferrer">
          {t('Ver teste de zWORMz Gaming','Watch the zWORMz Gaming test')} <ArrowUpRight size={14}/>
        </a>
      </div>}
      <h5>{t('Testes da comunidade','Community tests')}</h5>
      {load==='loading'&&<p role="status">{t('Carregando testes…','Loading reports…')}</p>}
      {load==='error'&&<p>{t('Os testes não carregaram agora. Você ainda pode enviar um resultado.','Reports could not load. You can still submit a result.')}</p>}
      {load==='ready'&&!examples.length&&<p>{t('Ainda não há envios da comunidade revisados para este jogo.','There are no reviewed community submissions for this game yet.')}</p>}
      {examples.length>0&&<div className="benchmark-toolbar">
        <p className="subtle">{examples.length} {t('teste(s) revisado(s)','reviewed report(s)')} · {matching.length} {t('com o mesmo hardware, resolução e preset','with the same hardware, resolution and preset')}</p>
        <label><input type="checkbox" checked={onlyMatches} onChange={event=>setOnlyMatches(event.target.checked)}/> {t('Filtrar pelo meu PC e preset','Filter by my PC and preset')}</label>
      </div>}
      {onlyMatches&&examples.length>0&&matching.length===0&&<p>{t('Nenhum teste com estes filtros.','No reports match these filters.')}</p>}
      <BenchmarkRequest t={t} game={game} pc={pc} target={target}/>
      {shown.map(item=><article className="benchmark-item" key={item.id}>
        <strong>{t('Média medida','Measured average')} · {item.fps} FPS · {resolutionText(item.resolution)} · {qualities(t)[benchmarkQualities.indexOf(item.quality)]}</strong>
        <p>{comparable(item)?t('Mesmo hardware, resolução e preset selecionados','Same selected hardware, resolution and preset'):t('Hardware, resolução ou preset diferentes','Different hardware, resolution or preset')}</p>
        <p>{item.cpu} · {item.gpu} · {item.ram} GB · {item.drive.toUpperCase()}</p>
        <dl className="benchmark-conditions">
          <div><dt>{t('Versão do jogo','Game version')}</dt><dd>{item.version}</dd></div>
          <div><dt>Ray tracing</dt><dd>{onOff(item.rayTracing)}</dd></div>
          <div><dt>Upscaling</dt><dd>{item.upscaling==='Off'?onOff(false):item.upscaling?[item.upscaling,item.upscalingPreset].filter(Boolean).join(' · '):onOff(undefined)}</dd></div>
          <div><dt>{t('Geração de quadros','Frame generation')}</dt><dd>{onOff(item.frameGeneration)}</dd></div>
        </dl>
        <p>{item.method}</p>
        {!/^https:\/\/(?:www\.)?github\.com\/sauloz20(?:[/?#]|$)/i.test(item.evidence)&&<a className="external" href={item.evidence} target="_blank" rel="noreferrer">{t('Ver evidência','View evidence')} <ArrowUpRight size={14}/></a>}
      </article>)}
      <details className="quick-details benchmark-submit" id="submit-benchmark">
        <summary>{t('Enviar meu resultado','Submit my result')}</summary>
      <form className="bench-form target-options-body" onSubmit={async event=>{
        event.preventDefault()
        if(!pc.cpu||!pc.gpu||!pc.ram||!pc.drive||!method.trim()||!version.trim()||!evidenceURL(evidence.trim())||
          !rayTracing||!upscaling||!frameGeneration||(upscaling!=='Off'&&!upscalingPreset.trim())||
          !Number.isFinite(Number(fps))||Number(fps)<=0||Number(fps)>1000) {setValid(true);return}
        const data:Benchmark={game:game.id,cpu:pc.cpu,gpu:pc.gpu,ram:pc.ram,drive:pc.drive,resolution:target.resolution,
          quality:benchmarkQualities[target.quality],fps:Number(fps),method:method.trim(),version:version.trim(),evidence:evidence.trim(),
          rayTracing:rayTracing==='on',upscaling,upscalingPreset:upscaling==='Off'?undefined:upscalingPreset.trim(),frameGeneration:frameGeneration==='on'}
        setValid(false)
        if(await submission.send({category:'benchmark-result',subject:game.name,target:targetLabel(t,target),message:JSON.stringify(data,null,2)})){
          setFPS('')
          save('mpj-benchmark-'+game.id+'-fps','')
        }
      }}>
        <p>{t('Meta selecionada','Selected target')} · {targetLabel(t,target)}</p>
        <p>{[game.name,pc.cpu,pc.gpu,pc.ram?memoryLabel(pc.ram):'',pc.drive.toUpperCase()].filter(Boolean).join(' · ')}</p>
        <label className="plain-field">{t('FPS médio medido','Measured average FPS')}<input type="number" min="1" max="1000" step="0.1" required value={fps}
          onChange={event=>{setFPS(event.target.value);save('mpj-benchmark-'+game.id+'-fps',event.target.value)}}/></label>
        <label className="plain-field">{t('Versão do jogo','Game version')}<input required maxLength={80} value={version} onChange={event=>setVersion(event.target.value)}/></label>
        <div className="pair">
          <Select label="Ray tracing" value={rayTracing} onChange={setRayTracing}>
            <option value="">{t('Selecione','Select')}</option><option value="off">{onOff(false)}</option><option value="on">{onOff(true)}</option>
          </Select>
          <Select label="Upscaling" value={upscaling} onChange={value=>setUpscaling(value as Upscaling|'')}>
            <option value="">{t('Selecione','Select')}</option>{upscalingModes.map(mode=><option key={mode} value={mode}>{mode==='Off'?onOff(false):mode==='Other'?t('Outro','Other'):mode}</option>)}
          </Select>
          <Select label={t('Geração de quadros','Frame generation')} value={frameGeneration} onChange={setFrameGeneration}>
            <option value="">{t('Selecione','Select')}</option><option value="off">{onOff(false)}</option><option value="on">{onOff(true)}</option>
          </Select>
          {upscaling&&upscaling!=='Off'&&<label className="plain-field">{t('Modo de upscaling','Upscaling preset')}<input required maxLength={80} placeholder={t('Ex.: Qualidade','E.g. Quality')}
            value={upscalingPreset} onChange={event=>setUpscalingPreset(event.target.value)}/></label>}
        </div>
        <label className="plain-field">{t('Link da evidência (HTTPS)','Evidence link (HTTPS)')}<input required type="url" maxLength={500} value={evidence} onChange={event=>setEvidence(event.target.value)}/></label>
        <label className="plain-field">{t('Como mediu?','How did you measure it?')}
          <textarea required maxLength={600} value={method} placeholder={t('Informe a cena, a duração e a ferramenta usada para medir.','Include the scene, duration, and tool used to measure FPS.')}
            onChange={event=>{setMethod(event.target.value);save('mpj-benchmark-'+game.id+'-method',event.target.value)}}/></label>
        {valid&&<p className="subtle" role="status">{t('Confira as peças, o disco, os ajustes gráficos e o link HTTPS da evidência.','Check the parts, drive, graphics settings, and HTTPS evidence link.')}</p>}
        <button className="secondary" type="submit" disabled={!submissionsAvailable||submission.sending}>{t('Enviar meu resultado','Submit my result')}</button>
        <p className="subtle"><CircleHelp size={14}/> {t('O Formspree recebe a configuração, as medições e o link de evidência. Após revisão, esses dados técnicos podem aparecer no catálogo. Evite incluir dados pessoais na descrição ou na evidência.','Formspree receives the setup, measurements, and evidence link. These technical details may appear in the catalog after review. Avoid including personal data in the description or evidence.')}</p>
        <p role="status">{submission.message}</p>
      </form>
      </details>
    </div>
  </section>
}
