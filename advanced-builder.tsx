import { useMemo, useState } from 'react'
import { ArrowRight, ListChecks } from 'lucide-react'
import { games, type Target } from './data'
import { boardById, type Build, type DDR } from './platform'
import { partPriceKeys, quoteTotal, suggestBuilds, type Quotes } from './plans'
import { Select, statusLabels, TargetOptions, targetLabel, type Translate } from './ui'

const currencies = ['BRL','USD','EUR','GBP'] as const
type Currency = typeof currencies[number]
export function BuildPlanner({t,target,setTarget,apply}: {t:Translate;target:Target;setTarget:(target:Target)=>void;apply:(build:Build,game?:typeof games[number])=>void}) {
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

  return <section className="panel build-planner" aria-labelledby="game-build-title">
    <h2 className="panel-title" id="game-build-title" tabIndex={-1}><ListChecks size={20}/>{t('Quais jogos quer rodar?','Which games do you want to run?')}</h2>
    <p>{t('Marque seus jogos para ver sugestões de peças e confira o resultado de cada jogo antes de carregar a montagem. Meta atual','Select your games to see parts suggestions and check each game’s result before loading a build. Current target')} · <strong>{targetLabel(t,target)}</strong>.</p>
    <fieldset className="plan-games"><legend>{t('Jogos','Games')}</legend>
      {games.map(game=><label key={game.id}><input type="checkbox" checked={selected.includes(game.id)} onChange={event=>setSelected(previous=>event.target.checked?[...previous,game.id]:previous.filter(id=>id!==game.id))}/>{game.name}</label>)}
    </fieldset>
    <TargetOptions t={t} target={target} onChange={setTarget}/>
    <details className="quick-details">
      <summary>{t('Filtrar por memória ou orçamento','Filter by memory or budget')}</summary>
      <div className="target-options-body">
      <div className="triple">
      <Select label={t('Geração da memória (opcional)','Memory generation (optional)')} value={ddr} onChange={value=>setDDR(value as typeof ddr)}>
        <option value="any">{t('Todas as gerações','All generations')}</option>{['DDR3','DDR4','DDR5'].map(value=><option key={value}>{value}</option>)}
      </Select>
      <Select label={t('Moeda','Currency')} value={currency} onChange={value=>{setCurrency(value as Currency);setBudget('')}}>{currencies.map(code=><option key={code}>{code}</option>)}</Select>
      <label className="plain-field">{t('Orçamento opcional','Optional budget')}<input type="number" min="0" step="1" value={budget} onChange={event=>setBudget(event.target.value)}/></label>
      </div>
      {!!budgetValue&&<label className="budget-filter"><input type="checkbox" checked={onlyBudget} onChange={event=>setOnlyBudget(event.target.checked)}/>{t('Mostrar só montagens cotadas dentro do orçamento','Only show priced builds within budget')}</label>}
      </div>
    </details>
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
        <button className="secondary" onClick={()=>apply(plan.build,plan.results.find(result=>result.status==='aligned')?.game??selectedGames[0])}>{t('Carregar no montador','Load into the builder')} <ArrowRight size={16}/></button>
      </article>
    })}</div>
    {!selected.length&&<p className="subtle">{t('Marque ao menos um jogo para gerar sugestões.','Select at least one game to see suggestions.')}</p>}
    {!!selected.length&&!list.length&&<p className="subtle">{t('Nenhuma montagem atende aos filtros com os dados disponíveis.','No build matches these filters with the available data.')}</p>}
  </section>
}
