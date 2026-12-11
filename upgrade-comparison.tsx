import { useState } from 'react'
import type { Game, PC, Target } from './data'
import { analyze, assess, catalogStatus, type Part } from './engine'
import { boardById, compatibleBoards } from './platform'
import { memoryLabel, partLabels, PartsFields, statusLabels, targetLabel, type Translate } from './ui'

export function UpgradeComparison({t,game,library,pc,target,boardId,candidate,onClose}: {
  t:Translate;game:Game;library:Game[];pc:PC;target:Target;boardId:string;candidate?:PC;onClose:()=>void
}) {
  const [video,setVideo]=useState<PC>(()=>({...pc,gpu:candidate?.gpu??pc.gpu}))
  const [platform,setPlatform]=useState<PC>(()=>({...pc,cpu:candidate?.cpu??pc.cpu,ram:candidate?.ram??pc.ram,drive:candidate?.drive??pc.drive}))
  const names=partLabels(t)
  const status=statusLabels(t)
  const board=boardById(boardId)
  const cpuChanged=Boolean(platform.cpu&&platform.cpu!==pc.cpu)
  const ramChanged=Boolean(platform.ram&&platform.ram!==pc.ram)
  const gpuChanged=Boolean(video.gpu&&video.gpu!==pc.gpu)
  const driveChanged=Boolean(platform.drive&&platform.drive!==pc.drive)
  const sockets=(cpu:PC['cpu'])=>[...new Set(compatibleBoards(cpu).filter(item=>!item.pending).map(item=>item.socket))]
  const currentSockets=board?.socket?[board.socket]:sockets(pc.cpu)
  const nextSockets=sockets(platform.cpu)
  const socketConflict=currentSockets.length>0&&nextSockets.length>0&&!currentSockets.some(socket=>nextSockets.includes(socket))
  const reference=analyze(game,pc,target).requirements
  const checks=assess(game,pc,reference)
  const solved=(next:PC)=> {
    const result=assess(game,next,reference)
    return (Object.keys(checks) as Part[]).filter(part=>checks[part]==='fail'&&result[part]==='pass').map(part=>names[part])
  }
  const columns=[
    {title:t('PC atual','Current PC'),pc,active:true},
    {title:t('Troca de GPU','GPU upgrade'),pc:video,active:gpuChanged},
    {title:t('Troca de CPU, RAM ou disco','CPU, RAM or drive upgrade'),pc:platform,active:cpuChanged||ramChanged||driveChanged},
  ]

  return <section className="panel compare-section" id="comparison" tabIndex={-1}>
    <div className="section-head"><h2>{t('Compare antes de trocar','Compare before upgrading')}</h2><button className="text-button" onClick={onClose}>{t('Fechar','Close')}</button></div>
    <p className="subtle">{game.name} · {targetLabel(t,target)}</p>
    <div className="upgrade-grid">{columns.map(({title,pc:setup,active},index)=>{
      const fixed=solved(setup)
      return <section className="upgrade-column" key={index}>
        <h3>{title}</h3>
        {index===0&&<dl className="upgrade-hardware">{(['cpu','gpu','ram','drive'] as const).map(part=><div key={part}><dt>{names[part]}</dt><dd>{part==='ram'?memoryLabel(pc.ram):pc[part]||'—'}</dd></div>)}</dl>}
        {index===1&&<PartsFields t={t} pc={video} onChange={setVideo} only={['gpu']}/>}
        {index===2&&<PartsFields t={t} pc={platform} onChange={setPlatform} only={['cpu','ram','drive']}/>}
        <p className="upgrade-outcome"><strong>{active?status[catalogStatus(game,setup,target)]:t('Selecione uma peça diferente','Choose a different part')}</strong></p>
        {index>0&&fixed.length>0&&<p className="subtle">{t('Requisito resolvido','Requirement met')} · {fixed.join(' · ')}</p>}
        {index===1&&gpuChanged&&<p className="subtle">{t('Confira na ficha da GPU a potência e os conectores exigidos da fonte, além do espaço no gabinete.','Check the GPU specifications for power supply wattage, connectors, and case clearance.')}</p>}
        {index===2&&cpuChanged&&<p className="subtle">{socketConflict
          ? t('Soquetes diferentes. Esta troca exige outra placa-mãe.','The sockets differ. This upgrade requires another motherboard.')
          : board?.cpus.includes(setup.cpu)
            ? t('O catálogo lista este processador para a sua placa. Confira a versão da BIOS.','The catalog lists this CPU for your board. Check the BIOS version.')
            : t('Confira o soquete, a lista de CPUs e a BIOS na ficha da placa-mãe.','Check the motherboard socket, CPU support list, and BIOS version.')}</p>}
        {index===2&&ramChanged&&<p className="subtle">{board?.maxGB&&setup.ram>board.maxGB&&!socketConflict
          ? t('A capacidade escolhida excede o limite da placa-mãe informada.','The selected capacity exceeds the stated motherboard limit.')
          : t('Confira a geração DDR, a capacidade máxima e o número de slots da placa-mãe usada na troca.','Check the DDR generation, capacity limit, and slots of the motherboard used in the upgrade.')}</p>}
      </section>
    })}</div>
    <details className="quick-details"><summary>{t('Comparar com outros jogos','Compare with other games')}</summary>
      <div className="table-wrap"><table><thead><tr><th scope="col">{t('Jogo','Game')}</th>{columns.map(column=><th scope="col" key={column.title}>{column.title}</th>)}</tr></thead>
        <tbody>{library.filter(item=>item.id!==game.id).map(item=><tr key={item.id}><th scope="row">{item.name}</th>
          {columns.map(column=><td key={column.title}>{column.active?status[catalogStatus(item,column.pc,target)]:'—'}</td>)}</tr>)}</tbody></table></div>
    </details>
  </section>
}
