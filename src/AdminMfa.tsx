import { useEffect, useState, type FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

type Factor = { id: string; friendly_name?: string }

export function AdminMfa({ client, onVerified }: { client: SupabaseClient; onVerified: () => void }) {
  const [factors, setFactors] = useState<Factor[]>()
  const [factorId, setFactorId] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [canEnroll, setCanEnroll] = useState(false)
  const [pending, setPending] = useState<{ id: string; qr: string }>()
  const [receipt, setReceipt] = useState('')

  async function enroll() {
    setError('')
    setBusy(true)
    try {
      const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp' })
      if (error) throw error
      setPending({ id: data.id, qr: data.totp.qr_code })
    } catch {
      setError('No se pudo iniciar el alta del autenticador.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    let active = true
    Promise.all([client.auth.mfa.listFactors(), client.rpc('can_enroll_shelter_mfa')]).then(([{ data, error }, eligibility]) => {
      if (!active) return
      setCanEnroll(!eligibility.error && eligibility.data === true)
      if (error || eligibility.error) setError('No se pudieron consultar tus factores.')
      else {
        setFactors(data.totp)
        setFactorId(data.totp[0]?.id ?? '')
      }
    }, () => { if (active) setError('No se pudieron consultar tus factores.') })
    return () => { active = false }
  }, [client, attempt])

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const selected = pending?.id ?? factorId
    if (busy || !selected) return
    const form = event.currentTarget
    const code = String(new FormData(form).get('code')).trim()
    if (!/^[0-9]{6}$/.test(code)) return
    setBusy(true)
    setError('')
    try {
      const { error } = await client.auth.mfa.challengeAndVerify({ factorId: selected, code })
      if (error) setError('No se pudo verificar el código. Inténtalo otra vez.')
      else if (pending) {
        setReceipt(pending.id)
        setPending(undefined)
      } else if (canEnroll) setReceipt(selected)
      else onVerified()
    } catch {
      setError('No se pudo verificar el código. Inténtalo otra vez.')
    } finally {
      form.reset()
      setBusy(false)
    }
  }

  return <form className="admin-card admin-login" onSubmit={verify}>
    <h2>Verificación en dos pasos</h2>
    {error && <p role="alert">{error}</p>}
    {!factors && (error
      ? <button type="button" className="linkbtn" onClick={() => { setError(''); setAttempt(n => n + 1) }}>Reintentar</button>
      : <p role="status">Consultando tus factores…</p>)}
    {factors?.length === 0 && <p>Solicita al responsable del refugio la incorporación supervisada de tu autenticador.</p>}
    {canEnroll && !pending && !receipt && factors && <button type="button" className="btn light" disabled={busy} onClick={() => void enroll()}>Configurar autenticador</button>}
    {pending && <><p>Escanea el código en tu aplicación de autenticación.</p><img src={pending.qr} alt="Código QR del autenticador" /></>}
    {receipt && <div><p>Solicita al responsable que apruebe este identificador de factor.</p><code>{receipt}</code>
      <button type="button" className="linkbtn" onClick={onVerified}>Comprobar aprobación</button></div>}
    {!receipt && (pending || !!factors?.length) && <>
      {!pending && <label>Autenticador<select value={factorId} disabled={busy} onChange={e => setFactorId(e.target.value)}>
        {factors?.map((factor, i) => <option key={factor.id} value={factor.id}>{factor.friendly_name || ('Autenticador ' + (i + 1))}</option>)}
      </select></label>}
      <label>Código de seis dígitos<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required disabled={busy} /></label>
      <button className="btn teal" disabled={busy}>{busy ? 'Verificando…' : 'Verificar código'}</button>
    </>}
  </form>
}
