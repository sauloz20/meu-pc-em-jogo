import { useState } from 'react'
import { submissionsAvailable, useSiteSubmission } from './site-submission'
import type { Translate } from './ui'

export function SiteFeedback({t}:{t:Translate}) {
  const [subject,setSubject] = useState('')
  const [suggestion,setSuggestion] = useState('')
  const {send,message,sending} = useSiteSubmission(t)
  return <section className="site-feedback" id="sugestoes" aria-labelledby="suggestion-title">
    <h2 id="suggestion-title">{t('Sugira uma melhoria','Suggest an improvement')}</h2>
    <form aria-describedby="suggestion-data" onSubmit={async event=>{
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
      <p id="suggestion-data">{t('O assunto e a mensagem são enviados ao Formspree para a equipe do site ler sua sugestão. Evite incluir dados pessoais.','The subject and message are sent to Formspree so the site team can read your feedback. Avoid including personal data.')}{' '}
        <a className="external" href="https://formspree.io/legal/privacy-policy/" target="_blank" rel="noreferrer">{t('Privacidade do Formspree','Formspree privacy')}</a>
      </p>
      <button className="secondary" type="submit" disabled={!submissionsAvailable||sending||!subject.trim()||!suggestion.trim()}>
        {t('Enviar sugestão','Send suggestion')}
      </button>
      <p role="status">{message}</p>
    </form>
  </section>
}
