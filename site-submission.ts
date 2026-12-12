import { useRef, useState } from 'react'
import type { Translate } from './ui'

const endpoint = import.meta.env.VITE_PUBLIC_FEEDBACK_ENDPOINT?.trim()
export const submissionsAvailable = /^https:\/\/formspree\.io\/f\/[a-z0-9]+$/i.test(endpoint ?? '')

export function useSiteSubmission(t: Translate) {
  const [status,setStatus] = useState<'idle'|'sending'|'sent'|'error'>('idle')
  const busy = useRef(false)
  async function send(fields: Record<string,string>) {
    if(!submissionsAvailable||!endpoint||busy.current) return false
    busy.current = true
    setStatus('sending')
    try {
      const response = await fetch(endpoint,{
        method:'POST',
        headers:{Accept:'application/json'},
        body:new URLSearchParams(fields),
      })
      if(!response.ok || (await response.json()).ok!==true) throw new Error('Submission rejected')
      setStatus('sent')
      return true
    } catch {
      setStatus('error')
      return false
    } finally {
      busy.current = false
    }
  }
  const message = !submissionsAvailable?t('Recebimento de envios temporariamente indisponível.','Submissions are temporarily unavailable.'):
    status==='sending'?t('Enviando…','Sending…'):
    status==='sent'?t('Envio recebido. Obrigado!','Submission received. Thank you!'):
    status==='error'?t('Não foi possível enviar. Tente novamente.','Could not send. Please try again.'):''
  return {send,message,sending:status==='sending'}
}
