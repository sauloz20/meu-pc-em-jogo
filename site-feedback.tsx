import { useState } from 'react'
import { submissionsAvailable, useSiteSubmission } from './site-submission'
import type { Translate } from './ui'

export function SiteFeedback({t}:{t:Translate}) {
  const [subject,setSubject] = useState('')
  const [suggestion,setSuggestion] = useState('')
  const {send,message,sending} = useSiteSubmission(t)
  return <section className="site-feedback" id="sugestoes" aria-labelledby="suggestion-title">
    <h2 id="suggestion-title">{t('Sugira uma melhoria','Suggest an improvement')}</h2>
    <form onSubmit={async event=>{
      event.preventDefault()
      if(!subject.trim()||!suggestion.trim()) return
      if(await send({category:'suggestion',subject:subject.trim(),message:suggestion.trim()})){
        setSubject('')
        setSuggestion('')
      }
    }}>
      <label className="plain-field">{t('Assunto','Subject')}
        <input required maxLength={80} value={subject} onChange={event=>setSubject(event.target.value)}/>
      </label>
      <label className="plain-field">{t('O que podemos melhorar?','What could we improve?')}
        <textarea required rows={4} maxLength={900} value={suggestion} onChange={event=>setSuggestion(event.target.value)}/>
      </label>
      <button className="secondary" type="submit" disabled={!submissionsAvailable||sending||!subject.trim()||!suggestion.trim()}>
        {t('Enviar sugestão','Send suggestion')}
      </button>
      <p role="status">{message}</p>
    </form>
  </section>
}
