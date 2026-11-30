import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Catalogue } from './Catalogue'
import { FooterSections, Header, StoryAndSteps } from './SiteSections'
import { PublishedSettings } from './publishedSettings'
import './style.css'

const admin = window.location.pathname.replace(/\/$/, '') === '/admin'
const Admin = lazy(() => import('./Admin').then(module => ({ default: module.Admin })))
createRoot(document.getElementById('root')!).render(admin ? <Suspense fallback={<main className="wrap admin"><p role="status">Cargando el panel…</p></main>}>
  <Admin />
</Suspense> : <PublishedSettings>
  <Header />
  <main><Catalogue /><StoryAndSteps /></main>
  <FooterSections />
</PublishedSettings>)
