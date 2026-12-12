import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { benchmarkRepository } from './benchmarks'
import type { Translate } from './ui'

export function SiteFeedback({t}:{t:Translate}) {
  const [subject,setSubject] = useState('')
  const [suggestion,setSuggestion] = useState('')
  return <section className="site-feedback" id="sugestoes" aria-labelledby="suggestion-title">
    <h2 id="suggestion-title">{t('Sugira uma melhoria','Suggest an improvement')}</h2>
    <form action={benchmarkRepository+'/issues/new'} method="get" target="_blank" rel="noopener noreferrer"
      aria-describedby="suggestion-delivery">
      <input type="hidden" name="title" value={'[Sugestão] '+subject.trim()}/>
      <input type="hidden" name="body" value={suggestion.trim()}/>
      <label className="plain-field">{t('Assunto','Subject')}
        <input required maxLength={80} value={subject} onChange={event=>setSubject(event.target.value)}/>
      </label>
      <label className="plain-field">{t('O que podemos melhorar?','What could we improve?')}
        <textarea required rows={4} maxLength={900} value={suggestion} onChange={event=>setSuggestion(event.target.value)}/>
      </label>
      <p id="suggestion-delivery">{t('Revise e confirme o envio no GitHub. A sugestão fica pública no repositório do projeto e requer uma conta.','Review and submit on GitHub. Your suggestion will be public in the project repository and requires an account.')}</p>
      <button className="secondary" type="submit" disabled={!subject.trim()||!suggestion.trim()}>
        {t('Revisar sugestão no GitHub','Review suggestion on GitHub')} <ArrowUpRight size={16}/>
      </button>
    </form>
  </section>
}
