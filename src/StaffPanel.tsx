import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './animals'

type Staff = { id: string; super: boolean; approved: boolean }
type Event = { id: string; actor: string; subject: string; action: string; changed_at: string }
type Action = 'alta' | 'aprobar' | 'revocar' | 'retirar'
type Proposal = { user: string; action: Action; factor: string | null }
const actions = { alta: 'Dar de alta', aprobar: 'Aprobar factor', revocar: 'Revocar factor', retirar: 'Retirar acceso' }
const uuid = '[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}'

export function StaffPanel() {
  const [data, setData] = useState<{ staff: Staff[]; history: Event[] }>()
  const [proposal, setProposal] = useState<Proposal>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, reload] = useState(0)

  useEffect(() => {
    let active = true
    void supabase?.rpc('shelter_staff').then(result => {
      if (!active) return
      if (result.error) setError('No se pudo consultar a los responsables.')
      else setData(result.data)
    })
    return () => { active = false }
  }, [revision])

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setNotice('')
    setError('')
    setProposal({ user: String(form.get('user')), action: String(form.get('action')) as Action,
      factor: String(form.get('factor') ?? '').trim() || null })
  }

  async function confirm() {
    if (!supabase || !proposal || busy) return
    setBusy(true)
    setError('')
    try {
      const result = await supabase.rpc('manage_shelter_staff', {
        p_user: proposal.user, p_action: proposal.action, p_factor: proposal.factor,
      })
      if (result.error?.code === 'PT403') {
        setError('Cierra sesión, vuelve a entrar con tu autenticador y repite la operación antes de cinco minutos.')
        return
      }
      if (result.error) throw result.error
      setNotice('Acceso actualizado.')
      setProposal(undefined)
      reload(value => value + 1)
    } catch {
      setError('No se pudo actualizar el acceso. Comprueba la cuenta y el factor con el operador.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="admin-card">
    <h2>Responsables del refugio</h2>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!data && !error && <p role="status">Consultando responsables…</p>}
    {!data && error && <button type="button" className="linkbtn" onClick={() => { setError(''); reload(n => n + 1) }}>Reintentar</button>}
    {data && !proposal && <>
      <ul>{data.staff.map(account => <li key={account.id}><code>{account.id}</code> · {account.super ? 'Superadministrador' : 'Administrador'} · {account.approved ? 'Factor aprobado' : 'Alta pendiente'}</li>)}</ul>
      <form onSubmit={review}>
        <label>Operación <select name="action">{Object.entries(actions).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>Identificador de cuenta <input name="user" pattern={uuid} required /></label>
        <label>Identificador de factor para aprobación <input name="factor" pattern={uuid} /></label>
        <button className="btn teal">Revisar operación</button>
      </form>
    </>}
    {proposal && <div role="group" aria-label="Confirmar cambio de acceso">
      <p>{actions[proposal.action]} · <code>{proposal.user}</code></p>
      {proposal.action === 'aprobar' && <p>Comprueba la identidad y el factor <code>{proposal.factor}</code> con el titular por el canal acordado.</p>}
      <button type="button" className="btn teal" disabled={busy || (proposal.action === 'aprobar' && !proposal.factor)} onClick={() => void confirm()}>Confirmar cambio de acceso</button>
      <button type="button" className="btn light" disabled={busy} onClick={() => { setProposal(undefined); setError('') }}>Cancelar</button>
    </div>}
    {!!data?.history.length && <><h3>Historial de accesos</h3><ul>{data.history.map(event => <li key={event.id}>
      <time dateTime={event.changed_at}>{new Date(event.changed_at).toLocaleString('es-PE')}</time> · {event.action} · Cuenta <code>{event.subject}</code> · Responsable <code>{event.actor}</code>
    </li>)}</ul></>}
  </section>
}
