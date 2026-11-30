import { useState } from "react"
import { config } from "./siteConfig"
import { waLink } from "./contact"
import { usePublishedSettings } from "./publishedSettings"

const logo = "/logo.png"

export function Header() {
  return <>
<nav className="top">
  <div className="wrap nav-in">
    <a className="brand" href="#inicio" aria-label="Ecovida Animal, inicio"><img src={logo} alt="" /><span><small>Asociación</small><b id="navName">Ecovida Animal</b></span></a>
    <div className="links">
      <a href="#adopta">Adopta</a>
      <a href="#historia">Nosotros</a>
      <a href="#como" className="hide-s">Cómo adoptar</a>
      <a href="#dona" className="cta">💚 Dona</a>
    </div>
  </div>
</nav>

<header className="hero paws" id="inicio">
  <div className="wrap hero-in">
    <div>
      <h1>Ellos te están <em>esperando</em> 🐾</h1>
      <p className="lead">Perritos y gatitos rescatados, curados y llenos de amor buscan una familia para siempre. Conócelos y dales una segunda oportunidad.</p>
      <div className="hero-btns">
        <a className="btn wood" href="#adopta">🏡 Quiero adoptar</a>
        <a className="btn light" href="#dona">💚 Quiero ayudar</a>
      </div>
    </div>
    <div className="hero-logo"><img src={logo} alt="Logo Asociación Ecovida Animal" /></div>
  </div>
  <svg className="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 C 240 70 480 0 720 25 S 1200 60 1440 20 L1440 60 L0 60Z" fill="#FBF6EC"/></svg>
</header>

</>
}

export function StoryAndSteps() {
  return <>
<section className="blk" id="historia" style={{ paddingTop: 20 }}>
  <div className="wrap hist">
    <div className="hist-text">
      <span className="kicker">Nuestra historia</span>
      <h2>Rescatamos, curamos y buscamos hogares</h2>
      <div>{config.HISTORIA.map(p => <p key={p}>{p}</p>)}<p>Desde {config.DESDE}, y contando. 💚</p></div>
    </div>
    <div className="values">
      <div className="val"><div className="ico">🚑</div><div><h3>Rescate</h3><p>Sacamos de la calle a perritos y gatitos abandonados o en peligro.</p></div></div>
      <div className="val"><div className="ico">💉</div><div><h3>Recuperación</h3><p>Los llevamos al veterinario, los vacunamos, desparasitamos y esterilizamos.</p></div></div>
      <div className="val"><div className="ico">🏡</div><div><h3>Adopción responsable</h3><p>Buscamos familias comprometidas y hacemos seguimiento después de la adopción.</p></div></div>
    </div>
  </div>
</section>


<section className="blk steps-bg" id="como">
  <div className="wrap">
    <div className="sec-head">
      <span className="kicker">Paso a paso</span>
      <h2>¿Cómo adoptar?</h2>
      <p>Es simple, pero lo hacemos con cuidado para que cada adopción sea para siempre.</p>
    </div>
    <div className="steps">
      <div className="step"><div className="ico">🔍</div><h3>Elige</h3><p>Mira los perfiles y encuentra al peludito que va con tu hogar y tu ritmo de vida.</p></div>
      <div className="step"><div className="ico">💬</div><h3>Escríbenos</h3><p>Toca “Quiero adoptarlo” en su ficha y conversamos por WhatsApp.</p></div>
      <div className="step"><div className="ico">🤝</div><h3>Conócelo</h3><p>Coordinamos una entrevista y una visita para que se conozcan.</p></div>
      <div className="step"><div className="ico">🏡</div><h3>Llévalo a casa</h3><p>Firmamos el compromiso de adopción y empieza su nueva vida contigo.</p></div>
    </div>
    <div className="reqs" id="reqsBox"><h3>Requisitos</h3><ul>{config.REQUISITOS.map(r => <li key={r}>{r}</li>)}</ul></div>
  </div>
</section>

</>
}

export function FooterSections() {
  return <>
<section className="blk dona paws" id="dona">
  <div className="wrap">
    <div className="sec-head">
      <span className="kicker">Dona aquí</span>
      <h2>Tu ayuda los mantiene a salvo</h2>
      <p>Cada sol se convierte en comida, vacunas y esterilizaciones. Si no puedes adoptar, también puedes ayudar.</p>
    </div>
    <Donations />
  </div>
</section>

<footer>
  <div className="wrap">
    <div className="foot">
      <a className="brand" href="#inicio" aria-label="Ecovida Animal, inicio"><img src={logo} alt="" /><span><small>Asociación</small><b id="footName">Ecovida Animal</b></span></a>
      <Social />
    </div>
    <p className="copy-line">© {new Date().getFullYear()} {config.NOMBRE} · {config.ZONA} · Hecho con 💚 para cada peludito</p>
  </div>
</footer>

</>
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [message, setMessage] = useState('Copiar')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value.replace(/\s/g, ''))
      setMessage('¡Copiado!')
      window.setTimeout(() => setMessage('Copiar'), 1800)
    } catch {
      setMessage('Mantén presionado')
    }
  }
  return <div className="copyrow">
    <div><small>{label}</small><b>{value}</b></div>
    <button type="button" className={message === '¡Copiado!' ? 'copy done' : 'copy'} onClick={copy}>{message}</button>
  </div>
}

function Donations() {
  const { NOMBRE, DONACION_ESPECIE } = config
  const { WHATSAPP: whatsapp, VOLUNTARIADO, PLIN, QR_PNG, YAPE_PLIN, YAPE_TITULAR, BANCO, CUENTA, CCI, CUENTA_TITULAR } = usePublishedSettings()
  return <div className="dgrid">
    {(YAPE_PLIN || PLIN || QR_PNG) && <div className="dcard"><div className="ico">📱</div><h3>Yape o Plin</h3><p>Rápido y desde tu celular. Cualquier monto ayuda.</p>
      {YAPE_PLIN && <CopyRow label="Yape" value={YAPE_PLIN} />}{PLIN && <CopyRow label="Plin" value={PLIN} />}{QR_PNG && <img width="200" style={{maxWidth:"100%"}} alt="QR de donación publicado por el refugio" src={"data:image/png;base64," + QR_PNG} />}{YAPE_TITULAR && <p>A nombre de: {YAPE_TITULAR}</p>}
    </div>}
    {(CUENTA || CCI) && <div className="dcard"><div className="ico">🏦</div><h3>Transferencia</h3>{BANCO && <p>Cuenta en {BANCO}:</p>}
      {CUENTA && <CopyRow label="N° de cuenta" value={CUENTA} />}{CCI && <CopyRow label="CCI" value={CCI} />}{CUENTA_TITULAR && <p>Titular: {CUENTA_TITULAR}</p>}
    </div>}
    {!!DONACION_ESPECIE.length && <div className="dcard"><div className="ico">🥫</div><h3>Donaciones en especie</h3><p>También recibimos:</p>
      <ul>{DONACION_ESPECIE.map(item => <li key={item}>{item}</li>)}</ul>
      {whatsapp && <a className="btn teal block" href={waLink(whatsapp, '¡Hola! Quiero donar cosas para los peluditos de ' + NOMBRE + ' 💚')} target="_blank" rel="noopener">Coordinar entrega</a>}
    </div>}
    {VOLUNTARIADO && <div className="dcard"><div className="ico">🤲</div><h3>Voluntariado y hogar temporal</h3><p>¿Tienes tiempo o espacio? Ayúdanos a pasear, bañar o dar un hogar temporal mientras encuentran familia.</p>
      <a className="btn orange block" href={waLink(VOLUNTARIADO, '¡Hola! Me gustaría ser voluntario/a o hogar temporal en ' + NOMBRE + ' 🐾')} target="_blank" rel="noopener">Quiero ser voluntario</a>
    </div>}
  </div>
}

function Social() {
  const { WHATSAPP: whatsapp, INSTAGRAM, FACEBOOK, TIKTOK, EMAIL } = usePublishedSettings()
  const links = [['📸 Instagram', INSTAGRAM], ['👍 Facebook', FACEBOOK], ['🎵 TikTok', TIKTOK], ['💬 WhatsApp', whatsapp ? waLink(whatsapp) : '']]
  return <div className="social">{EMAIL && <a href={"mailto:" + EMAIL}>Correo de contacto</a>}{links.filter(([, url]) => url.startsWith('https://')).map(([label, url]) =>
    <a key={label} href={url} target="_blank" rel="noopener">{label}</a>)}</div>
}
