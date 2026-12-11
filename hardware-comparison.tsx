import { useEffect, useState } from 'react'
import { ArrowLeftRight, ArrowUpRight, Cpu, Layers3, Link2 } from 'lucide-react'
import { CPUs, GPUs } from './data'
import { cpuInfo, gpuInfo } from './hardware-catalog'
import { cpuSpecs, gpuSpecs } from './comparison-data'
import { PartPicker } from './part-picker'
import type { Translate } from './ui'

type Category='cpu'|'gpu'
type Pair={category:Category;left:string;right:string}
type Specs=Partial<Record<'cores'|'threads'|'base'|'boost'|'power'|'memory'|'bus'|'single'|'overall'|'raster',number>> &
  Partial<Record<'architecture'|'memoryType'|'interface',string>>
const modelLists={cpu:Object.keys(CPUs).sort(),gpu:Object.keys(GPUs).sort()}
const specs:Record<Category,Record<string,Specs>>={cpu:cpuSpecs,gpu:gpuSpecs}
const modelSets={cpu:new Set(modelLists.cpu),gpu:new Set(modelLists.gpu)}
const presets={
  cpu:[['AMD Ryzen 5 5500','AMD Ryzen 5 5600'],['AMD Ryzen 5 5600','Intel Core i5-12400F'],['AMD Ryzen 7 7800X3D','AMD Ryzen 7 9800X3D']],
  gpu:[['GTX 1660 Super','RTX 4060'],['RTX 4060','Intel Arc B580'],['RTX 5070','Radeon RX 9070 XT']],
}

function readPair():Pair {
  const params=new URLSearchParams(location.search)
  const category=params.get('type')==='gpu'?'gpu':'cpu'
  const valid=(name:string|null)=>name&&modelSets[category].has(name)?name:''
  return {category,left:valid(params.get('left')),right:valid(params.get('right'))}
}

function comparisonURL(pair:Pair) {
  const url=new URL(location.pathname,location.origin)
  url.hash='compare'
  const params=new URLSearchParams({type:pair.category})
  if(pair.left) params.set('left',pair.left)
  if(pair.right) params.set('right',pair.right)
  url.search=params.toString()
  return url
}

export default function HardwareComparison({t}: {t:Translate}) {
  const [pair,setPair]=useState(readPair)
  const [copy,setCopy]=useState('')
  const [showLink,setShowLink]=useState(false)
  const [differencesOnly,setDifferencesOnly]=useState(false)
  const {category,left,right}=pair
  const cpu=category==='cpu'
  const info=cpu?cpuInfo:gpuInfo
  const Icon=cpu?Cpu:Layers3
  const detailsA=specs[category][left]
  const detailsB=specs[category][right]
  const ready=Boolean(left&&right&&left!==right)
  const differentKind=ready&&info(left).kind!==info(right).kind
  const kind=(name:string)=>{const value=info(name).kind
    return value==='mobile'?t('Notebook','Laptop'):value==='integrated'?t('Integrada','Integrated'):t('Desktop','Desktop')
  }
  const format=(value:number)=>new Intl.NumberFormat(t('pt-BR','en'),{maximumFractionDigits:2}).format(value)
  const fields:{key:keyof Specs;label:string;unit?:string}[]=cpu?[
    {key:'architecture',label:t('Arquitetura','Architecture')},{key:'cores',label:t('Núcleos','Cores')},
    {key:'threads',label:'Threads'},{key:'base',label:t('Frequência base','Base clock'),unit:'GHz'},
    {key:'boost',label:t('Frequência máxima','Boost clock'),unit:'GHz'},{key:'power',label:t('TDP informado','Reported TDP'),unit:'W'},
  ]:[
    {key:'architecture',label:t('Arquitetura','Architecture')},{key:'memory',label:'VRAM',unit:'GB'},
    {key:'memoryType',label:t('Tipo de memória','Memory type')},{key:'bus',label:t('Barramento de memória','Memory bus'),unit:'bits'},
    {key:'interface',label:'PCIe'},{key:'boost',label:t('Frequência máxima','Boost clock'),unit:'MHz'},
    {key:'power',label:t('Potência da placa (referência)','Reference board power'),unit:'W'},
  ]
  const metrics:{key:'single'|'overall'|'raster';label:string}[]=cpu?[
    {key:'single',label:t('Índice de um núcleo','Single-core index')},
    {key:'overall',label:t('Índice geral de CPU','Overall CPU index')},
  ]:[{key:'raster',label:t('Índice de rasterização','Rasterization index')}]
  const showBrand = !differencesOnly || info(left).brand !== info(right).brand
  const showKind = !differencesOnly || kind(left) !== kind(right)
  const visibleFields = fields.filter(({key})=>!differencesOnly||
    (detailsA?.[key]!==undefined&&detailsB?.[key]!==undefined&&detailsA[key]!==detailsB[key]))
  const hasComparableMetric=metrics.some(({key})=>detailsA?.[key]!==undefined&&detailsB?.[key]!==undefined)
  useEffect(()=>{
    const onRoute=()=>{setPair(readPair());setCopy('');setShowLink(false)}
    window.addEventListener('popstate',onRoute)
    return ()=>window.removeEventListener('popstate',onRoute)
  },[])

  function update(next:Pair) {
    setPair(next)
    setCopy('')
    setShowLink(false)
    history.replaceState(null,'',comparisonURL(next))
  }
  function switchCategory(next:Category) {
    if(next!==category) {
      setDifferencesOnly(false)
      update({category:next,left:'',right:''})
    }
  }
  function specValue(item:Specs|undefined,key:keyof Specs,unit?:string) {
    const value=item?.[key]
    return value===undefined?'—':typeof value==='number'?format(value)+(unit?' '+unit:''):value
  }
  async function share() {
    try{await navigator.clipboard.writeText(comparisonURL(pair).href);setCopy(t('Link copiado','Link copied'))}
    catch{setShowLink(true)}
  }
  return <div className="hardware-comparison">
    <header className="screen-intro arena-grid" data-page-enter>
      <h1>{t('Comparar peças','Compare hardware')}</h1>
      <p>{t('Escolha dois processadores ou duas placas de vídeo para comparar as especificações e os índices disponíveis.','Choose two processors or graphics cards to compare available specifications and performance indices.')}</p>
    </header>
    <div className={ready?'hardware-workspace has-results':'hardware-workspace'}>
    <section className="panel hardware-select" aria-labelledby="hardware-select-title">
      <h2 id="hardware-select-title">{t('Peças da comparação','Parts to compare')}</h2>
      <div role="group" aria-label={t('Tipo de peça','Hardware type')} className="build-paths">
      <button className="secondary" type="button" aria-pressed={cpu} onClick={()=>switchCategory('cpu')}><Cpu size={16}/>{t('Processadores','Processors')}</button>
      <button className="secondary" type="button" aria-pressed={!cpu} onClick={()=>switchCategory('gpu')}><Layers3 size={16}/>{t('Placas de vídeo','Graphics cards')}</button>
      </div>
      <div className="hardware-select-grid">
        {(['left','right'] as const).map((side,index)=><PartPicker key={category+side} t={t} label={t(cpu?'Processador':'Placa de vídeo',cpu?'Processor':'Graphics card')+' '+(index===0?'A':'B')}
          icon={<Icon size={16}/>} placeholder={t('Buscar por nome ou modelo','Search by name or model')} options={modelLists[category]}
          badge={name=>info(name).kind==='desktop'?'':kind(name)} keywords={name=>info(name).brand+' '+kind(name)}
          value={pair[side]} onChange={value=>update({...pair,[side]:value})}/>)}
      </div>
      <div className="panel-actions">
        <button className="secondary" type="button" disabled={!left&&!right} onClick={()=>update({category,left:right,right:left})}><ArrowLeftRight size={16}/>{t('Inverter peças','Swap parts')}</button>
        {ready&&<button className="text-button" type="button" onClick={share}><Link2 size={16}/>{t('Compartilhar comparação','Share comparison')}</button>}
        <span className="subtle" role="status">{copy}</span>
      </div>
      {showLink&&<label className="plain-field">{t('Link da comparação','Comparison link')}<input readOnly value={comparisonURL(pair).href} onFocus={event=>event.currentTarget.select()}/></label>}
      {!ready&&<div className="hardware-presets">
        <p className="subtle">{left&&left===right?t('Escolha dois modelos diferentes.','Choose two different models.'):t('Exemplos para começar','Examples to get started')}</p>
        <div className="panel-actions">{presets[category].filter(names=>names.every(name=>modelSets[category].has(name))).map(([a,b])=><button key={a+'|'+b} className="text-button" type="button"
          onClick={()=>update({category,left:a,right:b})}>{a} × {b}</button>)}</div>
      </div>}
    </section>
    {ready&&<div className="hardware-results" aria-live="polite">
      {differentKind&&<p className="hardware-platform-note">{t('Você escolheu peças de tipos diferentes. Em notebooks, o desempenho também depende dos limites de energia e da refrigeração do aparelho.','You selected different hardware types. Laptop performance also depends on the device’s power and cooling limits.')}</p>}
      <section className="panel comparison-specs">
        <div className="comparison-table-header">
          <h2>{t('Especificações lado a lado','Specifications side by side')}</h2>
          <label><input type="checkbox" checked={differencesOnly} onChange={event=>setDifferencesOnly(event.target.checked)}/> {t('Só diferenças','Differences only')}</label>
        </div>
        <div className="table-wrap"><table><thead><tr><th scope="col">{t('Característica','Specification')}</th><th scope="col">{left}</th><th scope="col">{right}</th></tr></thead>
          <tbody>
            {showBrand&&<tr><th scope="row">{t('Fabricante','Brand')}</th><td>{info(left).brand}</td><td>{info(right).brand}</td></tr>}
            {showKind&&<tr><th scope="row">{t('Tipo','Type')}</th><td>{kind(left)}</td><td>{kind(right)}</td></tr>}
            {visibleFields.map(({key,label,unit})=><tr key={key}><th scope="row">{label}</th><td>{specValue(detailsA,key,unit)}</td><td>{specValue(detailsB,key,unit)}</td></tr>)}
            {!showBrand&&!showKind&&!visibleFields.length&&
              <tr><td colSpan={3}>{t('Não há diferenças com dados para os dois modelos.','There are no differences with data for both models.')}</td></tr>}
          </tbody></table></div>
        <p className="subtle">{t('O traço indica dado indisponível para a variante selecionada.','A dash indicates data unavailable for the selected variant.')}</p>
      </section>
      <section className="panel comparison-indices">
        <h2>{t('Índices de desempenho','Performance indices')}</h2>
        <p className="subtle">{t('Escala de 0 a 100 do catálogo de referência. Os índices são indicativos e não representam FPS medido.','Reference catalog scale from 0 to 100. These indices are indicative and do not represent measured FPS.')}</p>
        {!hasComparableMetric&&<p className="hardware-platform-note">{t('Ainda não há um índice em comum para estas duas variantes.','There is no common index for these two variants yet.')}</p>}
        {metrics.map(({key,label})=>{
          const a=detailsA?.[key],b=detailsB?.[key]
          if(a===undefined&&b===undefined) return null
          const delta=!differentKind&&a!==undefined&&b!==undefined?a-b:undefined
          return <div className="hardware-metric" key={key}>
            <h3>{label}</h3>
            {[[left,a],[right,b]].map(([name,value],index)=><div className="hardware-meter" key={index}>
              <span>{name}</span>{typeof value==='number'?<meter aria-label={label+' · '+name} min={0} max={100} value={value}/>:<span/>}
              <strong>{typeof value==='number'?format(value)+'/100':'—'}</strong>
            </div>)}
            {delta!==undefined&&<p className="subtle">{delta===0?t('Mesmo índice nesta métrica.','Same index on this metric.'):
              (delta>0?left:right)+' · '+format(Math.abs(delta))+' '+t('ponto(s) a mais neste índice','point(s) higher on this index')}</p>}
          </div>
        })}
      </section>
    </div>}
    </div>
    <div className="hardware-sources subtle">
      <span>{t('Fontes','Sources')}</span>
      <a className="external" href="https://calculatebottleneck.com/dataset" target="_blank" rel="noreferrer">CalculateBottleneck v2.4 <ArrowUpRight size={13}/></a>
      {cpu?<a className="external" href="https://github.com/docyx/pc-part-dataset" target="_blank" rel="noreferrer">PC Part Dataset <ArrowUpRight size={13}/></a>:
        <a className="external" href="https://huggingface.co/datasets/Intelion/gpuark-gpu-dataset" target="_blank" rel="noreferrer">GPU Ark <ArrowUpRight size={13}/></a>}
    </div>
  </div>
}
