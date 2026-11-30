import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { loadAnimals, statuses, storage, type Animal } from './animals'
import { ageGroup, icon, isNone, list, norm } from './catalogueLogic'
import { waLink } from './contact'
import { usePublishedSettings } from './publishedSettings'
import { config } from './siteConfig'

const initial = { species: '', age: '', size: '', sex: '', name: '', adopted: false }
const filters = [
  { key: 'age', label: 'Edad', options: [['', 'Todas'], ['bebe', 'Menos de 1 año'], ['joven', '1 a 3 años'], ['adulto', '4 a 7 años'], ['mayor', '8 años a más']] },
  { key: 'size', label: 'Tamaño', options: [['', 'Todos'], ['pequeno', 'Pequeño'], ['mediano', 'Mediano'], ['grande', 'Grande']] },
  { key: 'sex', label: 'Sexo', options: [['', 'Ambos'], ['macho', 'Macho'], ['hembra', 'Hembra']] },
] as const

export function AnimalPhoto({ path, alt, species }: { path?: string; alt: string; species: Animal['especie'] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [source, setSource] = useState<{ path: string; url: string }>()
  useEffect(() => {
    const node = ref.current
    if (!path || !storage || !node) return
    const bucket = storage
    const controller = new AbortController()
    let imageUrl: string | undefined
    async function download(photo: string) {
      try {
        const { data } = await bucket.download(photo, {}, { signal: controller.signal, cache: 'no-store' })
        if (data && !controller.signal.aborted) {
          imageUrl = URL.createObjectURL(data)
          setSource({ path: photo, url: imageUrl })
        }
      } catch {
        // The placeholder remains visible when a photo is unavailable.
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      void download(path)
    }, { rootMargin: '200px' })
    observer.observe(node)
    return () => {
      observer.disconnect()
      controller.abort()
      if (imageUrl) URL.revokeObjectURL(imageUrl)
    }
  }, [path])
  return <div className="photo" ref={ref}>{source && source.path === path
    ? <img src={source.url} alt={alt} onError={() => setSource(undefined)} />
    : <div className="noimg" aria-hidden="true">{icon(species)}</div>}</div>
}

function Badge({ animal }: { animal: Animal }) {
  const status = statuses[animal.estado]
  return <span className={'badge ' + status.className}>{status.label}</span>
}

function Card({ animal: a, open }: { animal: Animal; open: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  const tags = list(a.caracter).slice(0, 3)
  const sterilized = list(a.salud).some(x => norm(x).includes('esteriliz'))
  const special = a.cuidados && !isNone(a.cuidados)
  return <a href={animalUrl(a.id)} className={'card' + (a.estado === 'adoptado' ? ' adopted' : '')} onClick={open} aria-label={'Conocer a ' + a.nombre}>
    <div className="ph">
      <AnimalPhoto path={a.fotos[0]} alt={a.nombre} species={a.especie} />
      <Badge animal={a} /><span className="sp-ic">{icon(a.especie)}</span>
      {a.fotos.length > 1 && <span className="nphotos">📷 {a.fotos.length}</span>}
    </div>
    <div className="cbody">
      <h3>{a.nombre}</h3>
      <div className="meta">{[a.edad, a.sexo, a.tamano].filter(Boolean).join(' · ')}</div>
      {(tags.length > 0 || sterilized || special) && <div className="tags">
        {tags.map((tag, i) => <span className="tag" key={i}>{tag}</span>)}
        {sterilized && <span className="tag ok">Esterilizado</span>}
        {special && <span className="tag care">Cuidados especiales</span>}
      </div>}
      <div className="more">{a.estado === 'adoptado' ? 'Ver su historia →' : 'Conocer a ' + a.nombre + ' →'}</div>
    </div>
  </a>
}

function Gallery({ animal: a }: { animal: Animal }) {
  const rail = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)
  function move(delta: number) {
    rail.current?.scrollTo({ left: (current + delta) * rail.current.clientWidth, behavior: 'smooth' })
  }
  return <>
    <div className="gal-wrap">
      <div className="gallery" tabIndex={0} ref={rail} aria-label="Galería de fotos" onScroll={e => {
        const node = e.currentTarget
        setCurrent(Math.round(node.scrollLeft / node.clientWidth))
      }} onKeyDown={e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          move(e.key === 'ArrowLeft' ? -1 : 1)
        }
      }}>
        {a.fotos.map((path, i) => <div key={path}><AnimalPhoto path={path} alt={a.nombre + ' foto ' + (i + 1)} species={a.especie} /></div>)}
      </div>
      {a.fotos.length > 1 && <>
        <button className="gal-nav prev" aria-label="Foto anterior" onClick={() => move(-1)}>‹</button>
        <button className="gal-nav next" aria-label="Foto siguiente" onClick={() => move(1)}>›</button>
      </>}
    </div>
    {a.fotos.length > 1 && <div className="dots" aria-hidden="true">{a.fotos.map((path, i) => <i key={path} className={current === i ? 'on' : ''} />)}</div>}
  </>
}

function Detail({ animal: a, close }: { animal: Animal; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    const previous = document.body.style.overflow
    dialog?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      document.body.style.overflow = previous
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  const { WHATSAPP: whatsapp } = usePublishedSettings()
  const health = list(a.salud)
  return <dialog ref={ref} className="overlay open animal-dialog" aria-labelledby="detail-title" onCancel={e => {
    e.preventDefault()
    close()
  }} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="sheet">
      <div className="sheet-head"><h2 id="detail-title">{icon(a.especie)} {a.nombre}</h2><button className="x" aria-label="Cerrar" onClick={close}>×</button></div>
      {!!a.fotos.length && <Gallery animal={a} />}
      <div className="sheet-body">
        <div className="d-badges"><Badge animal={a} /><span className="badge" style={{ background: 'var(--wood)' }}>{a.especie === 'perro' ? 'Perro' : 'Gato'}</span></div>
        <h3 className="d-title">{a.nombre}</h3>
        <div className="facts">{[['Edad', a.edad], ['Sexo', a.sexo], ['Tamaño', a.tamano], ['Raza', a.raza]].filter(([, value]) => value).map(([label, value]) =>
          <div className="fact" key={label}><b>{label}</b>{value}</div>)}</div>
        {!!list(a.caracter).length && <div className="tags">{list(a.caracter).map((tag, i) => <span className="tag" key={i}>{tag}</span>)}</div>}
        {a.historia && <div className="sec"><h4>Su historia</h4><p>{a.historia}</p></div>}
        {(health.length > 0 || a.enfermedades) && <div className="sec"><h4>Salud</h4>
          {!!health.length && <div className="tags" style={{ margin: '0 0 8px' }}>{health.map((tag, i) => <span className="tag ok" key={i}>✓ {tag}</span>)}</div>}
          {a.enfermedades && <p>{a.enfermedades}</p>}
        </div>}
        {a.cuidados && <div className="sec"><h4>Cuidados especiales</h4><p>{a.cuidados}</p></div>}
        {a.estado === 'adoptado' ? <div className="adopt-box" style={{ background: 'var(--wood-d)' }}>
          <b>🏡 ¡{a.nombre} ya tiene familia!</b><p>Gracias a quienes lo hicieron posible. Mira a los demás peluditos que siguen esperando.</p>
        </div> : <div className="adopt-box paws"><b>¿{a.nombre} es para ti?</b><p>Escríbenos y te contamos cómo conocerlo. ¡Te responderemos con mucho cariño!</p>
          {whatsapp && <>
            <a className="btn wood block" href={waLink(whatsapp, '¡Hola! Vi a ' + a.nombre + ' en la página de ' + config.NOMBRE + ' y me gustaría adoptarlo/a ' + icon(a.especie))} target="_blank" rel="noopener">💬 Quiero adoptar a {a.nombre}</a>
            <p className="note">o escribe al +{whatsapp}</p>
          </>}
        </div>}
      </div>
    </div>
  </dialog>
}

function AnimatedTotal({ total }: { total?: number }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const node = ref.current
    if (total === undefined || !node || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start = performance.now()
    let frame: number
    function update(now: number) {
      if (!node || total === undefined) return
      const progress = Math.min(1, (now - start) / 900)
      node.textContent = String(Math.round(total * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [total])
  return <b ref={ref}>{total ?? '–'}</b>
}

function animalUrl(id: string | null) {
  const url = new URL(window.location.href)
  if (id) url.searchParams.set('animal', id)
  else url.searchParams.delete('animal')
  return url.pathname + url.search + url.hash
}

function requestedAnimal() {
  return new URLSearchParams(window.location.search).get('animal')
}

export function Catalogue() {
  const [data, setData] = useState<{ animals: Animal[] } | { error: string }>()
  const [attempt, retry] = useState(0)
  const [filter, setFilter] = useState(initial)
  const [requested, setRequested] = useState(requestedAnimal)
  useEffect(() => {
    const synchronize = () => setRequested(requestedAnimal())
    window.addEventListener('popstate', synchronize)
    return () => window.removeEventListener('popstate', synchronize)
  }, [])

  function open(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    window.history.pushState({ ecovidaDetail: id }, '', animalUrl(id))
    setRequested(id)
  }

  function close() {
    if (requested && window.history.state?.ecovidaDetail === requested) {
      window.history.back()
    } else {
      window.history.replaceState(window.history.state, '', animalUrl(null))
      setRequested(null)
    }
  }
  useEffect(() => {
    let active = true
    loadAnimals(false).then(animals => { if (active) setData({ animals }) }, error => {
      if (active) setData({ error: error instanceof Error ? error.message : 'No se pudieron cargar los peluditos. Inténtalo en un ratito.' })
    })
    return () => { active = false }
  }, [attempt])
  const animals = data && 'animals' in data ? data.animals : undefined
  const selected = animals?.find(animal => animal.id === requested?.toLowerCase())
  useEffect(() => {
    if (!selected) return
    const title = document.title
    document.title = selected.nombre + ' · ' + title
    return () => { document.title = title }
  }, [selected])
  const adopted = animals?.filter(a => a.estado === 'adoptado').length
  const years = Math.max(1, new Date().getFullYear() - Number(config.DESDE))
  const filtered = Object.entries(filter).some(([key, value]) => key !== 'adopted' && value)
  const shown = animals?.filter(a =>
    (filter.adopted || a.estado !== 'adoptado') &&
    (!filter.species || a.especie === filter.species) &&
    (!filter.age || ageGroup(a.edad) === filter.age) &&
    (!filter.size || norm(a.tamano).includes(filter.size)) &&
    (!filter.sex || norm(a.sexo).includes(filter.sex)) &&
    norm(a.nombre).includes(norm(filter.name)))
  return <>
    <div className="wrap"><div className="stats">
      <div className="stat"><AnimatedTotal total={animals && adopted !== undefined ? animals.length - adopted : undefined} /><span>esperan un hogar</span></div>
      <div className="stat"><AnimatedTotal total={adopted === undefined ? undefined : adopted + config.ADOPTADOS_ANTES} /><span>ya fueron adoptados</span></div>
      <div className="stat"><b>{years}</b><span>{years === 1 ? 'año rescatando' : 'años rescatando'}</span></div>
    </div></div>
    <section className="blk" id="adopta"><div className="wrap">
      <div className="sec-head"><span className="kicker">En adopción</span><h2>Encuentra a tu nuevo mejor amigo</h2><p>Toca cualquier foto para conocer su historia, su salud y sus cuidados.</p></div>
      <div className="fbar" role="search">
        <div className="species" role="group" aria-label="Especie">
          {[['', '🐾', 'Todos'], ['perro', '🐶', 'Perros'], ['gato', '🐱', 'Gatos']].map(([value, emoji, label]) =>
            <button className="sp" key={value} aria-pressed={filter.species === value} onClick={() => setFilter({ ...filter, species: value })}><span className="ic">{emoji}</span>{label}</button>)}
        </div>
        <div className="frow">
          {filters.map(({ key, label, options }) => <div className={'fsel' + (filter[key] ? ' active' : '')} key={key}>
            <label htmlFor={key}>{label}</label><select id={key} value={filter[key]} onChange={e => setFilter({ ...filter, [key]: e.target.value })}>
              {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </div>)}
          <div className="fsel"><label htmlFor="filter-name">Nombre</label><input id="filter-name" type="search" placeholder="Buscar…" value={filter.name} onChange={e => setFilter({ ...filter, name: e.target.value })} /></div>
        </div>
      </div>
      <div className="fmeta">
        <span role="status">{!data ? 'Cargando…' : animals?.length && shown ? shown.length + (shown.length === 1 ? ' peludito' : ' peluditos') + (filtered ? ' con estos filtros' : ' para conocer') : ''}</span>
        <span className="catalogue-controls">
          <label className="toggle"><input type="checkbox" checked={filter.adopted} onChange={e => setFilter({ ...filter, adopted: e.target.checked })} /> Ver también adoptados</label>
          {filtered && <button className="linkbtn" onClick={() => setFilter({ ...initial, adopted: filter.adopted })}>Limpiar filtros</button>}
        </span>
      </div>
      {animals && requested !== null && !selected && <p role="status">La ficha no está disponible. <button className="linkbtn" onClick={close}>Volver al catálogo</button></p>}
      <div className="grid">
        {!data && <div className="empty"><div className="big">🐾</div>Cargando peluditos…</div>}
        {data && 'error' in data && <div className="empty" role="alert"><div className="big">😕</div>{data.error}<br /><button className="linkbtn" onClick={() => { setData(undefined); retry(attempt + 1) }}>Reintentar</button></div>}
        {shown && !shown.length && <div className="empty"><div className="big">{animals?.length ? '🔍' : '🐾'}</div>{animals?.length ? 'No hay peluditos con esos filtros. Prueba quitando alguno.' : 'Pronto verás aquí a los peluditos en adopción.'}</div>}
        {shown?.map(a => <Card key={a.id} animal={a} open={event => open(event, a.id)} />)}
      </div>
    </div></section>
    {selected && <Detail key={selected.id} animal={selected} close={close} />}
  </>
}
