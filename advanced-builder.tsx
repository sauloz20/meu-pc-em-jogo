import { useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, CircleHelp, Cpu, HardDrive, Layers3, ListChecks, MemoryStick, Wrench } from 'lucide-react'
import { GPUs, games, type GPU, type Target } from './data'
import { PartPicker } from './part-picker'
import { availableKits, boardById, checkBuild, compatibleBoards, desktopCPUs, updatePlatform, type Build, type DDR } from './platform'
import { partPriceKeys, quoteTotal, suggestBuilds, type Quotes } from './plans'
import { Select, statusLabels, TargetOptions, targetLabel, type Translate } from './ui'

const graphics = Object.keys(GPUs).filter(name=>!name.includes('(')).sort()
const currencies = ['BRL','USD','EUR','GBP'] as const
type Currency = typeof currencies[number]
const numeric = (value:string) => Math.max(0, Number(value)||0)

function NumberField({label,value,onChange,max}: {label:string;value:number|null;onChange:(value:number|null)=>void;max:number}) {
  return <label className="plain-field">{label}<input type="number" min={0} max={max} step={1}
    value={value ?? ''} onChange={event=>onChange(event.target.value===''?null:Math.min(max,numeric(event.target.value)))}/></label>
}

export function BuildEditor({t,build,onChange}: {t:Translate;build:Build;onChange:(build:Build)=>void}) {
  const choices = compatibleBoards(build.cpu)
  const board = boardById(build.boardId)
  const kits = availableKits(build.cpu,build.boardId)
  const checks = checkBuild(build)
  const states = {pass:t('Compatível','Matches'),fail:t('Incompatível','Mismatch'),pending:t('A conferir','Needs details')}
  const labels = {
    platform:t('Processador, placa-mãe e RAM','CPU, motherboard and RAM'),
    caseBoard:t('Formato da placa-mãe','Motherboard form factor'),
    clearance:t('Espaço para a placa de vídeo','GPU clearance'),
    power:t('Potência declarada da fonte','Declared PSU wattage'),
    connectors:t('Conectores PCIe de 8 pinos','8-pin PCIe power connectors'),
  }
  const ddrTypes = [...new Set(choices.map(item=>item.ddr))]
  const set = (patch:Partial<Build>)=>onChange(updatePlatform(build,patch))
  const step = (n:number,pt:string,en:string)=><h3 className="step-heading"><span className="step-index">{n}</span>{t(pt,en)}</h3>

  return <div className="build-editor">
    {step(1,'Processador','Processor')}
    <PartPicker t={t} icon={<Cpu size={16}/>} label={t('Buscar processador','Search processors')} options={desktopCPUs} value={build.cpu}
      placeholder={t('Ex.: i7-4770, Ryzen 5 ou i5-12400F','E.g. i7-4770, Ryzen 5 or i5-12400F')} onChange={cpu=>set({cpu:cpu as Build['cpu']})}/>
    {build.cpu&&<p className="subtle platform-hint">{choices.length ? choices[0].socket+' · '+ddrTypes.join(' / ') : t('Este processador ainda não tem uma placa-mãe cadastrada no montador. Escolha um modelo da lista.','This processor does not have a motherboard listed yet. Choose a model from the list.')}</p>}
    {step(2,'Placa-mãe','Motherboard')}
    <Select label={t('Placas compatíveis','Compatible motherboards')} value={build.boardId} disabled={!choices.length} onChange={boardId=>set({boardId})}>
      <option value="">{!build.cpu?t('Escolha o processador primeiro','Choose the processor first'):t('Selecione a placa-mãe','Select the motherboard')}</option>
      {choices.map(item=><option key={item.id} value={item.id}>{item.name} · {item.ddr}</option>)}
    </Select>
    {board&&<p className="subtle platform-hint">{board.ddr} · {board.slots} {t('slots','slots')} · {board.maxGB} GB · {board.format}. {t('Confira a versão da BIOS para sua CPU.','Check the BIOS version for your CPU.')} <a href={board.source} target="_blank" rel="noreferrer">{t('Ficha da placa','Board specs')} <ArrowUpRight size={12}/></a></p>}
    {step(3,'Memória RAM','RAM')}
    <Select label={t('Kits compatíveis','Compatible kits')} icon={<MemoryStick size={15}/>} value={build.kitId} disabled={!kits.length}
      onChange={kitId=>set({kitId,ram:kits.find(kit=>kit.id===kitId)?.capacity ?? 0})}>
      <option value="">{kits.length?t('Selecione a memória RAM','Select RAM'):t('Escolha a plataforma primeiro','Choose the platform first')}</option>
      {kits.map(kit=><option key={kit.id} value={kit.id}>{kit.ddr} · {kit.modules} × {kit.perModule} GB ({kit.capacity} GB)</option>)}
    </Select>
    {ddrTypes.length>1&&!board&&<p className="subtle platform-hint">{t('Este processador aceita mais de uma geração de RAM. A placa-mãe determina qual usar.','This processor supports more than one RAM generation. The motherboard decides which one to use.')}</p>}
    {step(4,'Placa de vídeo e disco','Graphics and storage')}
    <PartPicker t={t} icon={<Layers3 size={15}/>} label={t('Buscar placa de vídeo','Search graphics cards')} options={graphics} value={build.gpu}
      placeholder="Ex.: RTX 4060" onChange={gpu=>set({gpu:gpu as GPU|'',gpuLength:0,requiredWatts:0,gpu8pin:null})}/>
    <Select label={t('Disco','Drive')} icon={<HardDrive size={15}/>} value={build.drive} onChange={drive=>set({drive:drive as Build['drive']})}>
      <option value="">{t('Opcional','Optional')}</option><option value="ssd">SSD</option><option value="hdd">HDD</option>
    </Select>
    <details className="quick-details">
      <summary><Wrench size={16}/><span>{t('Conferir gabinete e fonte','Check case and power supply')}</span></summary>
      <div className="target-options-body">
        <p className="subtle">{t('Use os dados das fichas do gabinete, da fonte e do modelo exato da GPU. Campos vazios deixam a verificação pendente.','Use the specifications for your case, PSU, and exact GPU model. Leave unknown fields blank.')}</p>
        <Select label={t('Maior formato de placa-mãe suportado pelo gabinete','Largest motherboard format supported by the case')} value={build.caseFormat}
          onChange={caseFormat=>set({caseFormat:caseFormat as Build['caseFormat']})}>
          <option value="">{t('Não informado','Not provided')}</option>{['Mini-ITX','Micro-ATX','ATX'].map(item=><option key={item}>{item}</option>)}
        </Select>
        <div className="pair">
          <NumberField label={t('Limite do gabinete (mm)','Case clearance (mm)')} value={build.caseLimit||null} onChange={value=>set({caseLimit:value??0})} max={999}/>
          <NumberField label={t('Comprimento da GPU (mm)','GPU length (mm)')} value={build.gpuLength||null} onChange={value=>set({gpuLength:value??0})} max={999}/>
          <NumberField label={t('Potência da fonte (W)','PSU wattage (W)')} value={build.psuWatts||null} onChange={value=>set({psuWatts:value??0})} max={4000}/>
          <NumberField label={t('Fonte recomendada pelo fabricante da GPU (W)','GPU maker’s recommended PSU (W)')} value={build.requiredWatts||null} onChange={value=>set({requiredWatts:value??0})} max={4000}/>
          <NumberField label={t('Conectores 8 pinos na fonte','8-pin connectors on PSU')} value={build.psu8pin} onChange={psu8pin=>set({psu8pin})} max={12}/>
          <NumberField label={t('Conectores 8 pinos pedidos pela GPU','8-pin connectors required by GPU')} value={build.gpu8pin} onChange={gpu8pin=>set({gpu8pin})} max={12}/>
        </div>
        <p className="subtle">{t('Para 12V-2x6 ou conectores diferentes, confira a ficha da GPU e da fonte.','For 12V-2x6 or other connectors, check the GPU and PSU specifications.')}</p>
        <ul className="compat-checks">{Object.entries(checks).map(([key,status])=><li key={key}><span>{labels[key as keyof typeof checks]}</span><strong className={status}>{states[status]}</strong></li>)}</ul>
      </div>
    </details>
    <p className="subtle platform-hint">{checks.platform==='pass'?<><Check size={15}/>{t('Plataforma e kit de RAM compatíveis.','Platform and RAM kit match.')}</>:<><CircleHelp size={15}/>{t('Selecione placa-mãe e RAM para validar a plataforma.','Select a motherboard and RAM to check the platform.')}</>}</p>
  </div>
}

export function BuildPlanner({t,target,setTarget,apply}: {t:Translate;target:Target;setTarget:(target:Target)=>void;apply:(build:Build)=>void}) {
  const [selected,setSelected]=useState<string[]>([])
  const [ddr,setDDR]=useState<'any'|DDR>('any')
  const [currency,setCurrency]=useState<Currency>('BRL')
  const [budget,setBudget]=useState('')
  const [quotes,setQuotes]=useState<Record<string,Quotes>>({})
  const [onlyBudget,setOnlyBudget]=useState(false)
  const selectedGames = useMemo(()=>games.filter(game=>selected.includes(game.id)),[selected])
  const plans = useMemo(()=>suggestBuilds(selectedGames,target,ddr),[selectedGames,target,ddr])
  const costKeys={cpu:t('Processador','Processor'),gpu:t('Placa de vídeo','GPU'),board:t('Placa-mãe','Motherboard'),ram:'RAM',ssd:'SSD',psu:t('Fonte','Power supply'),case:t('Gabinete','Case')}
  const format=(value:number)=>new Intl.NumberFormat(t('pt-BR','en'),{style:'currency',currency}).format(value)
  const budgetValue=Number(budget)
  const quoteKey=(build:Build)=>[currency,build.cpu,build.gpu,build.boardId,build.kitId].join('|')
  const list=plans.filter(plan=>{const total=quoteTotal(quotes[quoteKey(plan.build)]??{});return !onlyBudget||!budgetValue||(total!==null&&total<=budgetValue)})
  const labels = statusLabels(t)

  return <details className="panel build-planner">
    <summary><ListChecks size={20}/><strong>{t('Monte um PC para seus jogos','Build a PC for your games')}</strong></summary>
    <p>{t('Escolha os jogos e compare uma montagem por geração de memória. A meta usada é','Choose your games and compare one build per memory generation. The current target is')} <strong>{targetLabel(t,target)}</strong>.</p>
    <fieldset className="plan-games"><legend>{t('Quais jogos quer jogar?','Which games do you want to play?')}</legend>
      {games.map(game=><label key={game.id}><input type="checkbox" checked={selected.includes(game.id)} onChange={event=>setSelected(previous=>event.target.checked?[...previous,game.id]:previous.filter(id=>id!==game.id))}/>{game.name}</label>)}
    </fieldset>
    <TargetOptions t={t} target={target} onChange={setTarget}/>
    <div className="triple">
      <Select label={t('Memória','Memory')} value={ddr} onChange={value=>setDDR(value as typeof ddr)}>
        <option value="any">{t('Todas as gerações','All generations')}</option>{['DDR3','DDR4','DDR5'].map(value=><option key={value}>{value}</option>)}
      </Select>
      <Select label={t('Moeda','Currency')} value={currency} onChange={value=>{setCurrency(value as Currency);setBudget('')}}>{currencies.map(code=><option key={code}>{code}</option>)}</Select>
      <label className="plain-field">{t('Orçamento opcional','Optional budget')}<input type="number" min="0" step="1" value={budget} onChange={event=>setBudget(event.target.value)}/></label>
    </div>
    {!!budgetValue&&<label className="budget-filter"><input type="checkbox" checked={onlyBudget} onChange={event=>setOnlyBudget(event.target.checked)}/>{t('Mostrar só montagens cotadas dentro do orçamento','Only show priced builds within budget')}</label>}
    <div className="plan-list">{list.map(plan=>{
      const key = quoteKey(plan.build)
      const total=quoteTotal(quotes[key]??{})
      const direct=boardById(plan.build.boardId)
      return <article className="plan-card" key={plan.ddr}>
        <h3>{plan.ddr}</h3><p>{plan.build.cpu} · {plan.build.gpu} · {plan.build.ram} GB</p><p>{direct?.name}</p>
        <ul>{plan.results.map(result=><li key={result.game.id}><span>{result.game.name}</span><strong>{labels[result.status]}</strong></li>)}</ul>
        <details className="quick-details"><summary>{t('Informar preços das peças','Enter your part prices')}</summary>
          <div className="target-options-body pair">{partPriceKeys.map(part=><label className="plain-field" key={part}>{costKeys[part]} ({currency})<input type="number" min="0" step="0.01" value={quotes[key]?.[part]??''}
            onChange={event=>{const value=event.target.value;setQuotes(previous=>({...previous,[key]:{...previous[key],[part]:value}}))}}/></label>)}</div></details>
        <p className="subtle">{total===null?t('Preencha os preços para verificar o orçamento.','Enter prices to check your budget.'):format(total)+(budgetValue?' · '+(total<=budgetValue?t('Dentro do orçamento','Within budget'):t('Acima do orçamento','Over budget')):'')}</p>
        <button className="secondary" onClick={()=>apply(plan.build)}>{t('Carregar no montador','Load into the builder')} <ArrowRight size={16}/></button>
      </article>
    })}</div>
    {!selected.length&&<p className="subtle">{t('Marque ao menos um jogo para gerar sugestões.','Select at least one game to see suggestions.')}</p>}
    {!!selected.length&&!list.length&&<p className="subtle">{t('Nenhuma montagem atende aos filtros com os dados disponíveis.','No build matches these filters with the available data.')}</p>}
  </details>
}
