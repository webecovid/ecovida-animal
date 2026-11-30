import { useEffect, useState, type FormEvent } from 'react'
import { StaffPanel } from './StaffPanel'
import { supabase } from './animals'
import { readSettings, siteFields, siteValues, type SiteRecord, type SiteValues } from './publishedSettings'

type Entry = { id: string; changed_at: string; actor: string; previous: SiteValues; financial: boolean }
type Factor = { id: string; friendly_name?: string }

export function SiteSettingsAdmin() {
  const [allowed, setAllowed] = useState<boolean>()
  const [record, setRecord] = useState<SiteRecord>()
  const [draft, setDraft] = useState<SiteValues>({})
  const [history, setHistory] = useState<Entry[]>([])
  const [proposal, setProposal] = useState<SiteValues>()
  const [factors, setFactors] = useState<Factor[]>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const client = supabase
    if (!client) return
    let active = true
    async function load() {
      try {
        const access = await client!.rpc('can_manage_site_settings')
        if (access.error) throw access.error
        if (!active) return
        setAllowed(access.data === true)
        if (!access.data) return
        const [data, events] = await Promise.all([readSettings(), client!.rpc('get_site_settings_history')])
        if (events.error) throw events.error
        if (active) {
          setRecord(data)
          setDraft(siteValues(data.settings))
          setHistory(events.data)
        }
      } catch {
        if (active) setError('No se pudo cargar la configuración del sitio.')
      }
    }
    void load()
    return () => { active = false }
  }, [reload])

  async function save() {
    if (!record || !proposal || !supabase) return
    const { error, data } = await supabase.rpc('update_site_settings', { p_revision: record.revision, p_settings: proposal })
    if (error?.code === 'PT403') {
      const result = await supabase.auth.mfa.listFactors()
      if (result.error || !result.data.totp.length) throw new Error('Hace falta verificar un autenticador aprobado.')
      setFactors(result.data.totp)
      setError('Confirma el cambio con un código nuevo de tu autenticador.')
      return
    }
    if (error) {
      if (error.code === 'PT503') throw new Error('El operador debe habilitar el canal independiente de alertas antes de publicar cambios financieros.')
      if (error.code === '40001') throw new Error('La configuración cambió. Cárgala de nuevo antes de editar.')
      if (error.code === '22023') throw new Error('Revisa el formato de los datos ingresados.')
      throw new Error('No se pudo guardar la configuración.')
    }
    setRecord(data)
    setDraft(siteValues(data.settings))
    setProposal(undefined)
    setFactors(undefined)
    setNotice('Configuración publicada en el catálogo.')
    const events = await supabase.rpc('get_site_settings_history')
    if (!events.error) setHistory(events.data)
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const values = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      if (factors) {
        const result = await supabase.auth.mfa.challengeAndVerify({
          factorId: String(values.get('factor')), code: String(values.get('code')),
        })
        if (result.error) throw new Error('No se pudo verificar el código.')
      }
      await save()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo guardar la configuración.')
    } finally {
      setBusy(false)
    }
  }

  async function loadQr(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      if (file.type !== 'image/png' || file.size > 49152) throw new Error()
      const bitmap = await createImageBitmap(file)
      try {
        if (bitmap.width > 1024 || bitmap.height > 1024) throw new Error()
        const canvas = document.createElement('canvas')
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error()
        ctx.drawImage(bitmap, 0, 0)
        const png = canvas.toDataURL('image/png').split(',')[1]
        if (!png || png.length > 65536) throw new Error()
        setDraft(values => ({ ...values, QR_PNG: png }))
      } finally { bitmap.close() }
    } catch { setError('Usa un QR PNG válido de hasta 48 KiB y 1024 píxeles por lado.') }
    finally { setBusy(false) }
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!record) return
    const next = { ...record.settings }
    const current = siteValues(record.settings)
    for (const [key] of siteFields) {
      const value = (draft[key] ?? '').trim()
      if (current[key] !== value) next[key] = value
    }
    setError('')
    setNotice('')
    setProposal(next)
  }

  if (allowed === false) return null
  return <>
  <section className="admin-card">
    <h2>Contacto y donaciones</h2>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <button type="button" className="linkbtn" disabled={busy} onClick={() => {
      setProposal(undefined); setFactors(undefined); setError(''); setNotice(''); setRecord(undefined); setReload(n => n + 1)
    }}>Volver a cargar configuración</button>
    {!record && !error && <p role="status">Cargando configuración…</p>}
    {record && !proposal && <form onSubmit={review}>
      <div className="admin-fields">{siteFields.map(([key, label]) => key === 'QR_PNG' ? <div key={key}>
        <label>{label}<input type="file" accept="image/png" disabled={busy} onChange={e => void loadQr(e.target.files?.[0])} /></label>
        {draft.QR_PNG && <><img alt="QR propuesto" width="160" src={'data:image/png;base64,' + draft.QR_PNG} /><button type="button" className="linkbtn" disabled={busy} onClick={() => setDraft(d => ({ ...d, QR_PNG: '' }))}>Quitar QR</button></>}
      </div> : <label key={key}>{label}
        <input maxLength={250} value={draft[key] ?? ''} onChange={event => setDraft(value => ({ ...value, [key]: event.target.value }))} />
      </label>)}</div>
      <button className="btn teal" disabled={busy}>Revisar cambios</button>
    </form>}
    {record && proposal && <form onSubmit={confirm}>
      <h3>Confirmar datos públicos</h3>
      <dl>{siteFields.filter(([key]) => siteValues(record.settings)[key] !== siteValues(proposal)[key]).map(([key, label]) => <div key={key}>
        <dt>{label}</dt><dd>{key === 'QR_PNG' ? <>
          {record.settings.QR_PNG && <img width="160" alt="QR anterior" src={'data:image/png;base64,' + record.settings.QR_PNG} />}
          {proposal.QR_PNG ? <img width="160" alt="QR nuevo" src={'data:image/png;base64,' + proposal.QR_PNG} /> : 'Retirar QR'}
          <p>Escanea el QR y verifica el titular y el destino en tu aplicación antes de guardar.</p>
        </> : <>{siteValues(record.settings)[key] || 'Vacío'} → {siteValues(proposal)[key] || 'Vacío'}</>}</dd>
      </div>)}</dl>
      {factors && <>
        <label>Autenticador<select name="factor" required>{factors.map((factor, i) =>
          <option value={factor.id} key={factor.id}>{factor.friendly_name || 'Autenticador ' + (i + 1)}</option>)}</select></label>
        <label>Código de seis dígitos<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required /></label>
      </>}
      <div className="admin-actions">
        <button className="btn teal" disabled={busy}>Confirmar y guardar</button>
        <button type="button" className="btn light" disabled={busy} onClick={() => { setProposal(undefined); setFactors(undefined); setError('') }}>Cancelar</button>
      </div>
    </form>}
    {!!history.length && <section>
      <h3>Historial de configuración</h3>
      <ul>{history.map(entry => <li key={entry.id}>
        <time dateTime={entry.changed_at}>{new Date(entry.changed_at).toLocaleString('es-PE')}</time>{entry.financial && ' · Cambio financiero'} · Responsable <code>{entry.actor}</code> · Registro <code>{entry.id}</code>
        {' '}<button type="button" className="linkbtn" disabled={!!proposal || busy}
          onClick={() => { setNotice(''); setError(''); setProposal(entry.previous) }}>Revisar restauración</button>
      </li>)}</ul>
    </section>}
  </section>
  {allowed && <StaffPanel />}
  </>
}
