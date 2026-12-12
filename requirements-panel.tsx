import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { Game, PC, Target } from './data'
import { assess, publishedRequirementParts, sameTarget } from './engine'
import { compareRequirementModels } from './requirement-comparison'
import { memoryLabel, partLabels, storageLabel, targetLabel, type Translate } from './ui'

type Level = 'minimum' | 'recommended' | 'profile'

export default function RequirementsPanel({ t, game, pc, target }: { t: Translate; game: Game; pc: PC; target: Target }) {
  const profile = game.profiles.find(option => sameTarget(option, target))
  const candidates = {
    minimum: game.minimum,
    recommended: game.recommended,
    profile: profile?.requirements,
  }
  const levels = (['minimum', 'recommended', 'profile'] as const).filter(option => {
    const sheet = candidates[option]
    return sheet && Object.values(publishedRequirementParts(game, sheet)).some(Boolean)
  })
  const [selectedLevel, setLevel] = useState<Level>('minimum')
  const level = levels.includes(selectedLevel) ? selectedLevel : levels[0]
  const requirement = level ? candidates[level] ?? game.minimum : game.minimum
  const labels: Record<Level, string> = {
    minimum: t('Mínimo', 'Minimum'),
    recommended: t('Recomendado', 'Recommended'),
    profile: t('Meta atual', 'Current target'),
  }
  const checks = assess(game, pc, requirement)
  const part = partLabels(t)
  const published = publishedRequirementParts(game, requirement)
  const missingParts = (['cpu', 'gpu', 'ram', 'drive'] as const).filter(kind => !published[kind])
    .map(kind => kind==='ram'?part.ram:part[kind].toLowerCase())
  const officialURL = level === 'profile' ? game.source : game.requirementsSource ?? game.source
  const comparisons = {
    cpu: pc.cpu ? compareRequirementModels('cpu', pc.cpu, requirement.cpu) : [],
    gpu: pc.gpu ? compareRequirementModels('gpu', pc.gpu, requirement.gpu) : [],
  }
  const hasPercent = [...comparisons.cpu, ...comparisons.gpu].some(row => row.difference !== undefined && row.difference !== 0)
  const showIndexSource = [...comparisons.cpu, ...comparisons.gpu].some(row => row.metric === 'cpu-index' || row.metric === 'gpu-index')
  const space = requirement.space ?? game.space
  const optionalDrive = !requirement.driveSpec && !requirement.ssd && !game.ssd
  const driveLabel = requirement.driveSpec === 'nvme' ? 'SSD NVMe' :
    requirement.driveSpec === 'directstorage' ? 'SSD (DirectStorage)' :
    requirement.driveSpec === 'hdd7200-or-ssd' ? t('HD de 7.200 RPM ou SSD', '7,200 RPM HDD or SSD') :
    optionalDrive ? (game.ssdSuggested ? t('SSD sugerido', 'SSD suggested') : t('Sem exigência de tipo de disco', 'No drive type required')) : 'SSD'
  const driveResult = optionalDrive ? null :
    checks.drive === 'pass' ? t('Seu tipo de disco atende', 'Your drive type meets this requirement') :
    checks.drive === 'fail' ? t('Seu tipo de disco fica abaixo da exigência', 'Your drive type falls below this requirement') :
    t('Confirme se o disco atende à especificação', 'Confirm that the drive meets the specification')
  const ramDelta = pc.ram && requirement.ram !== null ? pc.ram - requirement.ram : null
  const formatPercent = (value: number) => new Intl.NumberFormat(t('pt-BR', 'en'), {
    style: 'percent', maximumFractionDigits: 1,
  }).format(Math.abs(value) / 100)

  return <section className="diagnosis-panel requirement-comparison" aria-labelledby="requirement-heading">
    <div className="requirements-head">
      <h3 id="requirement-heading">{t('Requisitos oficiais','Official requirements')}</h3>
      {levels.length>1&&<div className="switch" role="group" aria-label={t('Nível dos requisitos', 'Requirement level')}>
        {levels.map(option =>
          <button key={option} type="button" aria-pressed={level === option} onClick={() => setLevel(option)}>{labels[option]}</button>
        )}
      </div>}
    </div>
    {!level?<div className="requirement-empty">
      <strong>{t('Requisitos de hardware a definir','Hardware requirements pending')}</strong>
      <p>{t('O estúdio ainda não publicou dados suficientes para comparar as peças do seu PC.', 'The publisher has yet to release enough information to compare your PC components.')}</p>
    </div>:<div aria-live="polite">
      <p className="requirement-sheet-label"><strong>{labels[level]}{level === 'profile' && profile ? ' · '+targetLabel(t, profile) : ''}</strong></p>
      {missingParts.length>0&&<p className="subtle">{t('Sem dados oficiais nesta ficha para','This tier has no official data for')} {new Intl.ListFormat(t('pt-BR','en')).format(missingParts)}.</p>}
      <dl className="requirement-parts">
        {(['cpu', 'gpu'] as const).filter(kind=>published[kind]).map(kind => {
          const selected = pc[kind]
          const official = requirement[kind === 'cpu' ? 'cpuText' : 'gpuText'] ??
            (requirement[kind].join(' / ') || (kind === 'gpu' && requirement.gpuRule === 'any' ? t('Qualquer placa de vídeo', 'Any graphics card') :
              kind === 'cpu' && requirement.cpuBaseline ? t(
                `Pelo menos ${requirement.cpuBaseline.cores} núcleos e ${requirement.cpuBaseline.baseGHz} GHz de frequência base`,
                `At least ${requirement.cpuBaseline.cores} cores and ${requirement.cpuBaseline.baseGHz} GHz base clock`) : ''))
          const rows = comparisons[kind]
          return <div key={kind}>
            <dt><strong>{part[kind]}</strong>{selected&&<small>{selected}</small>}</dt>
            <dd>
              <p><span className="subtle">{t('O jogo pede', 'Game requirement')} · </span>{official}</p>
              {checks[kind] === 'fail' && <p className="fail">{t('Sua peça fica fora das exigências oficiais desta ficha.', 'Your part falls outside the official requirements for this tier.')}</p>}
              {checks[kind] === 'pass' && !rows.some(row => row.sameModel) &&
                <p className="pass">{t('Sua peça corresponde ao critério publicado.', 'Your part matches the published criterion.')}</p>}
              {rows.length > 0 && <ul>{rows.map(row => {
                const { reference, sameModel, metric, difference, referenceValue, selectedValue, source } = row
                if (sameModel) return <li key={reference}><strong>{reference}</strong> · <span className={checks[kind] === 'fail' ? '' : 'pass'}>{t('Mesmo modelo da ficha', 'Same model as the requirement')}</span></li>
                if (difference === undefined) return <li key={reference}><strong>{reference}</strong> · <span className="subtle">{t('Sem índice comparável', 'No comparable index')}</span></li>
                const equal = difference === 0
                const more = difference > 0
                const percentage = formatPercent(difference)
                const unit = metric === 'cpu-index' || metric === 'gpu-index' ? '/100' : ''
                const description = metric === 'cores' ?
                  (equal ? t('Mesmo número de núcleos', 'Same core count') :
                    percentage+' '+(more ? t('mais núcleos', 'more cores') : t('menos núcleos', 'fewer cores'))) :
                  metric === 'cinebench-r23' ? percentage+' '+(more ?
                    t('acima no Cinebench R23 multi-core', 'higher in Cinebench R23 multi-core') :
                    t('abaixo no Cinebench R23 multi-core', 'lower in Cinebench R23 multi-core')) :
                  (equal ? t('Mesmo índice', 'Same index') :
                    percentage+' '+(more ? t('acima no índice', 'higher on the index') : t('abaixo no índice', 'lower on the index')))
                return <li key={reference}><strong>{reference}</strong> · <span className={metric === 'cores' || equal ? '' : more ? 'pass' : 'fail'}>{description}</span>
                  <small className="subtle">{t('Seu PC', 'Your PC')} {selectedValue}{unit} · {t('Referência', 'Reference')} {referenceValue}{unit}
                    {source&&<> · <a className="requirement-metric-source" href={source} target="_blank" rel="noreferrer">CPU-Monkey</a></>}
                  </small>
                </li>
              })}</ul>}
              {!selected && <p className="subtle">{t('Selecione sua peça para comparar.', 'Select your part to compare.')}</p>}
              {selected && checks[kind] === 'unknown' && rows.length === 0 &&
                <p className="subtle">{t('A ficha descreve uma especificação técnica, sem um modelo para calcular um percentual.', 'This tier gives a technical specification without a model for a percentage comparison.')}</p>}
            </dd>
          </div>
        })}
        {published.ram&&<div>
          <dt><strong>{part.ram}</strong>{pc.ram > 0 && <small>{memoryLabel(pc.ram)}</small>}</dt>
          <dd><p>{t('O jogo pede', 'Game requirement')} · {memoryLabel(requirement.ram)}</p>
            {ramDelta !== null && <p className={ramDelta < 0 ? 'fail' : 'pass'}>{ramDelta === 0 ? t('Mesma quantidade de RAM da ficha', 'Same amount of RAM as the requirement') :
              memoryLabel(Math.abs(ramDelta))+' '+(ramDelta > 0 ? t('a mais', 'more') : t('a menos', 'less'))}</p>}
          </dd>
        </div>}
        {published.drive&&<div>
          <dt><strong>{part.drive}</strong>{pc.drive && <small>{pc.drive.toUpperCase()}</small>}</dt>
          <dd><p>{driveLabel}{space !== null && ' · '+storageLabel(space)+' '+t('livres', 'free')}</p>
            {driveResult && <p className={checks.drive}>{driveResult}</p>}
            {space !== null && <p className="subtle">{t('Confira o espaço livre no seu disco.', 'Check the space available on your drive.')}</p>}
          </dd>
        </div>}
      </dl>
    </div>}
    {hasPercent&&<p className="subtle">{t('Os percentuais comparam as métricas indicadas. Confira a aba Testes de FPS para medições no jogo.', 'Percentages compare the stated metrics. See FPS tests for in-game measurements.')}</p>}
    <div className="panel-actions">
      <a className="external" href={officialURL} target="_blank" rel="noreferrer">{officialURL===game.store?t('Ver página oficial na Steam','View official Steam page'):t('Ficha oficial', 'Official specs')} <ArrowUpRight size={15}/></a>
      {officialURL!==game.store&&<a className="external" href={game.store} target="_blank" rel="noreferrer">Steam <ArrowUpRight size={15}/></a>}
      {showIndexSource&&<a className="external" href="https://calculatebottleneck.com/dataset" target="_blank" rel="noreferrer">{t('Fonte dos índices', 'Index source')} <ArrowUpRight size={15}/></a>}
    </div>
  </section>
}
