import { useState } from 'react'
import { ArrowUpRight, Printer } from 'lucide-react'
import { games, type Target } from './data'
import { analyze, catalogStatus, type CatalogStatus } from './engine'
import { buildReady, type Build } from './platform'
import { buildParts, buildReview } from './build-review'
import { Select, statusLabels, targetLabel, type Translate } from './ui'

export type SavedBuild={id:string;name:string;pc:Build}
const confidence:Record<CatalogStatus,number>={aligned:3,recommended:2,minimum:1,below:0,unknown:0,incomplete:0}

export function CompareBuilds({t,current,saved,target}: {t:Translate;current:Build;saved:SavedBuild[];target:Target}) {
  const [first,setFirst]=useState('current')
  const [second,setSecond]=useState('')
  const [currency,setCurrency]=useState(t('BRL','USD'))
  const [prices,setPrices]=useState<Record<string,string>>({})
  const options=[{id:'current',name:t('Montagem atual','Current build'),pc:current},...saved]
  const a=options.find(item=>item.id===first)??options[0]
  const b=options.find(item=>item.id===second)
  const money=(amount:number)=>new Intl.NumberFormat(t('pt-BR','en'),{style:'currency',currency}).format(amount)
  const currentPriceKey=JSON.stringify([current.cpu,current.boardId,current.kitId,current.gpu,current.drive,current.reused??[],current.accessories])
  const priceKey=(id:string)=>currency+'-'+(id==='current'?currentPriceKey:id)
  const price=(id:string)=>prices[priceKey(id)]??''
  const parse=(value:string)=>value.trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0?Math.round(Number(value)*100):undefined
  const costA=parse(price(a.id))
  const costB=b?parse(price(b.id)):undefined
  const canCompare=b&&a.id!==b.id&&buildReady(a.pc)&&buildReady(b.pc)
  const status=statusLabels(t)
  const pending=(build:Build)=>buildReview(t,build).filter(item=>item.status!=='pass')
  const rows=canCompare?games.map(game=>({game,a:catalogStatus(game,a.pc,target),b:catalogStatus(game,b.pc,target),
    gapA:analyze(game,a.pc,target).verdict==='targetGap',gapB:analyze(game,b.pc,target).verdict==='targetGap'})):[]
  const expensive=costA!==undefined&&costB!==undefined&&costA!==costB?(costB>costA?'b':'a'):null
  const improved=expensive?rows.filter(row=>confidence[row[expensive]]>confidence[row[expensive==='a'?'b':'a']]):[]
  const aChecks=pending(a.pc)
  const bChecks=canCompare?pending(b.pc):[]
  const partsB=canCompare?buildParts(t,b.pc):[]
  const resolved=expensive==='a'?bChecks.filter(item=>!aChecks.some(other=>other.id===item.id)):
    expensive==='b'?aChecks.filter(item=>!bChecks.some(other=>other.id===item.id)):[]
  const selector=(label:string,value:string,onChange:(id:string)=>void)=> <Select label={label} value={value} onChange={onChange}>
    <option value="">{t('Selecione uma montagem','Select a build')}</option>{options.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}
  </Select>
  return <details className="panel full-build-compare">
    <summary>{t('Comparar duas montagens','Compare two builds')}</summary>
    <p className="subtle">{t('Salve uma montagem para compará-la com a atual. O teste usa a mesma meta nos dois PCs.','Save a build to compare with the current one. The check uses the same target for both PCs.')} · {targetLabel(t,target)}</p>
    <div className="pair">{selector(t('Montagem A','Build A'),a.id,setFirst)}{selector(t('Montagem B','Build B'),b?.id??'',setSecond)}</div>
    {b&&!canCompare&&<p className="subtle">{a.id===b.id?t('Escolha duas montagens diferentes.','Choose two different builds.'):
      t('Conclua as peças principais das duas montagens para comparar.','Finish choosing the main parts in both builds to compare.')}</p>}
    {canCompare&&<>
      <div className="compare-costs">
        <Select label={t('Moeda','Currency')} value={currency} onChange={setCurrency}>{['BRL','USD','EUR','GBP'].map(code=><option key={code}>{code}</option>)}</Select>
        {[a,b].map((item,i)=><label className="plain-field" key={item.id}>{t('Total a gastar na montagem','Total to spend on build')} {i===0?'A':'B'}
          <input type="number" min="0" step="0.01" value={price(item.id)} onChange={event=>{const value=event.target.value;setPrices(previous=>({...previous,[priceKey(item.id)]:value}))}}/></label>)}
      </div>
      <p className="subtle">{t('Informe o total das peças a comprar em cada montagem, usando a mesma moeda.','Enter the total for parts you plan to buy in each build, using the same currency.')}</p>
      {costA!==undefined&&costB!==undefined&&<div className="compare-price-result">
        <strong>{expensive?t('Diferença','Difference')+' · '+money(Math.abs(costB-costA)/100):t('As duas montagens têm o mesmo custo informado','Both builds have the same entered cost')}</strong>
        {expensive&&<><p>{t('Montagem mais cara','More expensive build')} · {expensive==='a'?a.name:b.name}</p>
          <p>{improved.length?t('Atende a requisitos adicionais em','Meets additional requirements in')+' '+improved.map(row=>row.game.name).join(', '):
            t('As fichas disponíveis não confirmam requisitos adicionais atendidos.','The available specs do not confirm additional requirements being met.')}</p>
          {resolved.length>0&&<p>{t('Pendências resolvidas','Checks resolved')} · {resolved.map(item=>item.label).join(' · ')}</p>}
        </>}
      </div>}
      <div className="table-wrap"><table><thead><tr><th scope="col">{t('Peça','Part')}</th><th scope="col">{a.name}</th><th scope="col">{b.name}</th></tr></thead>
        <tbody>{buildParts(t,a.pc).map((part,index)=>{
          const other=partsB[index]
          const label=(item:typeof part)=>item.value?(item.qty&&item.qty>1?item.qty+' × ':'')+item.value+(item.reused?' · '+t('Reaproveitada','Reused'):''):'—'
          return <tr key={part.id}><th scope="row">{part.label}</th><td>{label(part)}</td><td>{label(other)}</td></tr>
        })}<tr><th scope="row">{t('Pendências','Open checks')}</th><td>{aChecks.map(item=>item.label).join(' · ')||'—'}</td><td>{bChecks.map(item=>item.label).join(' · ')||'—'}</td></tr>
        </tbody></table></div>
      <details className="quick-details"><summary>{t('Ver resultado por jogo','See results by game')}</summary>
        <div className="table-wrap"><table><thead><tr><th scope="col">{t('Jogo','Game')}</th><th scope="col">{a.name}</th><th scope="col">{b.name}</th></tr></thead>
          <tbody>{rows.map(row=><tr key={row.game.id}><th scope="row">{row.game.name}</th>
            <td>{row.gapA?t('Abaixo da meta','Below target'):status[row.a]}</td><td>{row.gapB?t('Abaixo da meta','Below target'):status[row.b]}</td></tr>)}</tbody>
        </table></div>
      </details>
    </>}
  </details>
}

export function ShoppingSheet({t,build,name}: {t:Translate;build:Build;name:string}) {
  const pending=buildReview(t,build).filter(item=>item.status!=='pass')
  return <details className="panel shopping-sheet">
    <summary>{t('Lista de compra','Shopping list')}</summary>
    <h3>{name.trim()||t('Montagem atual','Current build')}</h3>
    <button type="button" className="secondary print-trigger" onClick={()=>window.print()}><Printer size={16}/>{t('Imprimir ou salvar em PDF','Print or save as PDF')}</button>
    <div className="table-wrap"><table><thead><tr><th scope="col">{t('Peça','Part')}</th><th scope="col">{t('Modelo ou especificação','Model or specification')}</th><th scope="col">{t('Qtd.','Qty.')}</th><th scope="col">{t('Situação','Status')}</th></tr></thead>
      <tbody>{buildParts(t,build).map(part=><tr key={part.id}><th scope="row">{part.label}</th><td>{part.value||'—'} {part.source&&<a className="external" href={part.source} target="_blank" rel="noreferrer">{t('Ficha','Specs')} <ArrowUpRight size={12}/></a>}</td>
        <td>{part.value&&part.qty?part.qty:'—'}</td><td>{part.reused?t('Já tenho','Already owned'):part.value?t('Comprar','Buy'):
          part.id==='extras'||part.id==='fans'?t('Opcional','Optional'):t('A definir','To decide')}</td></tr>)}</tbody>
    </table></div>
    <h4>{t('O que ainda precisa ser conferido','What still needs checking')}</h4>
    <ul>{pending.map(item=><li key={item.id}><strong>{item.label}</strong> · {item.action}
      {item.source&&<> <a className="external" href={item.source} target="_blank" rel="noreferrer">{t('Ficha do fabricante','Manufacturer specs')}</a></>}</li>)}</ul>
  </details>
}
