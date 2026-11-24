import { createRoot } from 'react-dom/client'
import { Admin } from './Admin'
import { Catalogue } from './Catalogue'
import { FooterSections, Header, StoryAndSteps } from './SiteSections'
import './style.css'

const admin = window.location.pathname.replace(/\/$/, '') === '/admin'
createRoot(document.getElementById('root')!).render(admin ? <Admin /> : <>
  <Header />
  <main><Catalogue /><StoryAndSteps /></main>
  <FooterSections />
</>)
