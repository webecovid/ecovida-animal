import { AdminMfa } from './AdminMfa'
import { SiteSettingsAdmin } from './SiteSettingsAdmin'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AnimalPhoto } from './Catalogue'
import { loadAnimals, statuses, supabase, type Animal, type Draft } from './animals'
import { deleteAnimal, preparePhoto, saveAnimal } from './adminApi'

const blank: Draft = {
  nombre: '', especie: 'perro', edad: '', sexo: '', tamano: '', raza: '',
  caracter: '', historia: '', salud: '', enfermedades: '', cuidados: '', estado: 'disponible',
}

const fields = [
  ['nombre', 'Nombre', 100], ['edad', 'Edad (p. ej. 6 meses)', 80], ['raza', 'Raza', 100],
  ['caracter', 'Personalidad (separar con comas)', 500], ['salud', 'Salud (separar con comas)', 500],
  ['historia', 'Historia', 5000], ['enfermedades', 'Enfermedades', 2000], ['cuidados', 'Cuidados especiales', 2000],
] as const

type Photo = { id: string; value: string | Blob }
type Feedback = { text: string; error?: boolean }
const cleanupNotice = 'Quedaron fotos sin limpiar. Revisa el bucket en Supabase antes de eliminarlas.'

function Login() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!supabase || busy) return
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: String(form.get('email')).trim(), password: String(form.get('password')),
      })
      if (error) setError('No se pudo iniciar sesión. Revisa tus datos e inténtalo otra vez.')
    } catch {
      setError('No se pudo conectar. Inténtalo otra vez.')
    } finally {
      setBusy(false)
    }
  }
  return <form className="admin-card admin-login" onSubmit={login}>
    <h2>Iniciar sesión</h2>
    <label>Correo electrónico<input name="email" type="email" autoComplete="username" required /></label>
    <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
    {error && <p role="alert">{error}</p>}
    <button className="btn teal" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button>
  </form>
}

function Preview({ photo, species }: { photo: Photo; species: Animal['especie'] }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const node = image.current
    if (!node || typeof photo.value === 'string') return
    const url = URL.createObjectURL(photo.value)
    node.src = url
    return () => URL.revokeObjectURL(url)
  }, [photo.value])
  return typeof photo.value === 'string'
    ? <AnimalPhoto path={photo.value} alt="Foto de la ficha" species={species} />
    : <img ref={image} alt="Foto pendiente de guardar" />
}

function AnimalForm({ animal, cancel, done }: { animal?: Animal; cancel: () => void; done: (result: Feedback) => void }) {
  const [id] = useState(() => animal?.id ?? crypto.randomUUID())
  const [draft, setDraft] = useState<Draft>(() => animal ? Object.fromEntries(Object.keys(blank).map(key => [key, animal[key as keyof Draft]])) as Draft : { ...blank })
  const [photos, setPhotos] = useState<Photo[]>(() => animal?.fotos.map(path => ({ id: path, value: path })) ?? [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])

  function change<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft(current => ({ ...current, [field]: value }))
  }

  async function choose(files: File[]) {
    if (!files.length || busy) return
    if (photos.length + files.length > 8) {
      setError('Puedes añadir hasta 8 fotos por ficha.')
      return
    }
    setError('')
    setBusy(true)
    try {
      const prepared: Photo[] = []
      for (const file of files) prepared.push({ id: crypto.randomUUID(), value: await preparePhoto(file) })
      setPhotos(current => [...current, ...prepared])
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo preparar la foto.')
    } finally {
      setBusy(false)
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    if (!draft.nombre.trim()) {
      setError('Escribe el nombre del animal.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const record = Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, value.trim()])) as Draft
      const cleaned = await saveAnimal(id, record, photos.map(photo => photo.value), animal)
      done({ text: cleaned ? 'Ficha guardada.' : 'Ficha guardada. ' + cleanupNotice })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo guardar la ficha.')
    } finally {
      setBusy(false)
    }
  }

  return <form className="admin-card" onSubmit={submit}>
    <h2 ref={heading} tabIndex={-1}>{animal ? 'Editar a ' + animal.nombre : 'Registrar animal'}</h2>
    <p>Los datos y fotos de las fichas visibles se publican en el catálogo. Incluye solo información del animal.</p>
    <fieldset disabled={busy}>
      <div className="admin-fields">
        {fields.map(([key, label, limit]) => <label key={key}>{label}
          {limit >= 2000
            ? <textarea value={draft[key]} maxLength={limit} rows={3} onChange={e => change(key, e.target.value)} />
            : <input value={draft[key]} maxLength={limit} required={key === 'nombre'} onChange={e => change(key, e.target.value)} />}
        </label>)}
        <label>Especie<select value={draft.especie} onChange={e => change('especie', e.target.value as Draft['especie'])}><option value="perro">Perro</option><option value="gato">Gato</option></select></label>
        <label>Sexo<select value={draft.sexo} onChange={e => change('sexo', e.target.value)}><option value="">Sin especificar</option><option>Macho</option><option>Hembra</option></select></label>
        <label>Tamaño<select value={draft.tamano} onChange={e => change('tamano', e.target.value)}><option value="">Sin especificar</option><option>Pequeño</option><option>Mediano</option><option>Grande</option></select></label>
        <label>Estado<select value={draft.estado} onChange={e => change('estado', e.target.value as Draft['estado'])}>
          {Object.entries(statuses).map(([key, status]) => <option value={key} key={key}>{status.label}</option>)}
        </select></label>
      </div>
      <label className="file-input">Fotografías (hasta 8, JPG, PNG o WebP, máximo 5 MB)
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={photos.length >= 8} onChange={e => {
          const files = Array.from(e.currentTarget.files ?? [])
          e.currentTarget.value = ''
          void choose(files)
        }} />
      </label>
      {!!photos.length && <div className="admin-photos">{photos.map((photo, i) => <div key={photo.id}>
        <div className="admin-preview"><Preview photo={photo} species={draft.especie} /></div>
        {i === 0 ? <span>Portada</span> : <button type="button" className="linkbtn" onClick={() => setPhotos(current => [photo, ...current.filter(item => item.id !== photo.id)])}>Usar de portada</button>}
        <button type="button" className="linkbtn" aria-label={'Quitar foto ' + (i + 1)} onClick={() => setPhotos(current => current.filter(item => item.id !== photo.id))}>Quitar</button>
      </div>)}</div>}
      <div className="admin-actions">
        <button className="btn teal">Guardar ficha</button><button type="button" className="btn light" onClick={cancel}>Cancelar</button>
      </div>
    </fieldset>
    {busy && <p role="status">Procesando…</p>}
    {error && <p role="alert">{error}</p>}
  </form>
}

function Dashboard() {
  const [animals, setAnimals] = useState<Animal[]>()
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState<Feedback>()
  const [refresh, setRefresh] = useState(0)
  const [editing, setEditing] = useState<Animal | 'new'>()
  const [deleting, setDeleting] = useState<Animal>()
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    loadAnimals(true).then(data => { if (active) setAnimals(data) }, () => {
      if (active) setError('No se pudo cargar la lista de animales.')
    })
    return () => { active = false }
  }, [refresh])

  function reload() {
    setAnimals(undefined)
    setError('')
    setRefresh(current => current + 1)
  }

  async function remove(animal: Animal) {
    setBusy(true)
    setFeedback(undefined)
    try {
      const cleaned = await deleteAnimal(animal)
      setFeedback({ text: cleaned ? 'Ficha eliminada.' : 'Ficha eliminada. ' + cleanupNotice })
      setDeleting(undefined)
      reload()
    } catch (error) {
      setFeedback({ error: true, text: error instanceof Error ? error.message : 'No se pudo eliminar la ficha.' })
      setDeleting(undefined)
      reload()
    } finally {
      setBusy(false)
    }
  }

  return <>
    <div className="admin-actions">
      <button className="btn teal" disabled={!!editing || !!deleting || busy} onClick={() => { setEditing('new'); setFeedback(undefined) }}>Registrar animal</button>
      <button className="btn light" disabled={!!deleting || busy} onClick={() => { setEditing(undefined); reload() }}>Actualizar lista</button>
    </div>
    {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    {editing && <AnimalForm key={editing === 'new' ? 'new' : editing.id} animal={editing === 'new' ? undefined : editing} cancel={() => setEditing(undefined)} done={result => {
      setFeedback(result)
      setEditing(undefined)
      reload()
    }} />}
    {deleting && <div className="admin-card" role="group" aria-label="Confirmar eliminación">
      <p>¿Eliminar la ficha de {deleting.nombre} y sus fotos?</p>
      <div className="admin-actions">
        <button className="btn wood" disabled={busy} onClick={() => void remove(deleting)}>{busy ? 'Eliminando…' : 'Eliminar definitivamente'}</button>
        <button className="btn light" disabled={busy} onClick={() => setDeleting(undefined)}>Cancelar</button>
      </div>
    </div>}
    <SiteSettingsAdmin />
    {error && <p role="alert">{error}</p>}
    {!animals && !error && <p role="status">Cargando animales…</p>}
    {animals && <>
      <div className="admin-stats">
        {Object.entries(statuses).map(([key, status]) => <div className="stat" key={key}><b>{animals.filter(a => a.estado === key).length}</b><span>{status.label}</span></div>)}
      </div>
      <section className="admin-card">
        <h2>Animales ({animals.length})</h2>
        {!animals.length && <p>Todavía no hay fichas registradas.</p>}
        <ul className="admin-list">{animals.map(animal => <li key={animal.id}>
          <div className="admin-list-photo"><AnimalPhoto path={animal.fotos[0]} alt={animal.nombre} species={animal.especie} /></div>
          <div><strong>{animal.nombre}</strong><div className="meta">{statuses[animal.estado].label} · {animal.especie}</div></div>
          <div className="admin-actions">
            <button className="linkbtn" disabled={!!editing || !!deleting || busy} onClick={() => { setEditing(animal); setFeedback(undefined) }}>Editar</button>
            <button className="linkbtn" disabled={!!editing || !!deleting || busy} onClick={() => { setDeleting(animal); setFeedback(undefined); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Eliminar</button>
          </div>
        </li>)}</ul>
      </section>
    </>}
  </>
}

export function Admin() {
  const [session, setSession] = useState<Session | null>()
  const [access, setAccess] = useState<{ user: string; allowed: boolean; error?: boolean }>()
  const [signOutError, setSignOutError] = useState(false)
  const [checking, recheck] = useState(0)
  const user = session?.user.id
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, current) => {
      setSession(current)
      if (event === 'SIGNED_OUT') setAccess(undefined)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!supabase || !user) return
    let active = true
    void supabase.rpc('is_shelter_admin').then(({ data, error }) => {
      if (active) setAccess({ user, allowed: data === true, error: !!error })
    }, () => {
      if (active) setAccess({ user, allowed: false, error: true })
    })
    return () => { active = false }
  }, [user, checking])

  async function signOut() {
    setSignOutError(false)
    try {
      const result = await supabase?.auth.signOut({ scope: 'local' })
      if (result?.error) setSignOutError(true)
    } catch {
      setSignOutError(true)
    }
  }

  return <main className="wrap admin">
    <header className="admin-heading">
      <div><a href="/" className="linkbtn">Volver al catálogo</a><h1>Administración · Ecovida Animal</h1></div>
      {session && <button className="btn wood" onClick={() => void signOut()}>Cerrar sesión</button>}
    </header>
    {signOutError && <p role="alert">No se pudo cerrar sesión. Inténtalo otra vez.</p>}
    {!supabase ? <p role="alert">Falta configurar Supabase.</p>
      : session === undefined ? <p role="status">Cargando sesión…</p>
      : !session ? <Login />
      : !access || access.user !== user ? <p role="status">Verificando permisos…</p>
      : access.error ? <p role="alert">No se pudieron verificar los permisos. <button className="linkbtn" onClick={() => { setAccess(undefined); recheck(checking + 1) }}>Reintentar</button></p>
      : !access.allowed ? <AdminMfa key={user} client={supabase} onVerified={() => recheck(n => n + 1)} />
      : <Dashboard key={user} />}
  </main>
}
