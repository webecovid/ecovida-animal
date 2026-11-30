import { defineConfig, loadEnv, type Plugin } from 'vite'
import { Buffer } from 'node:buffer'
import { cwd } from 'node:process'

function isPublicKey(key: string) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true
  try {
    const parts = key.split('.')
    return parts.length === 3 && JSON.parse(Buffer.from(parts[1], 'base64url').toString()).role === 'anon'
  } catch {
    return false
  }
}

function publicMetadata(value: string | undefined): Plugin {
  const parsed = value ? new URL(value) : undefined
  if (parsed && (parsed.protocol !== 'https:' || parsed.pathname !== '/' || parsed.search ||
    parsed.hash || parsed.username || parsed.password || parsed.port ||
    !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(parsed.hostname) || /^\d+(?:\.\d+){3}$/.test(parsed.hostname))) {
    throw new Error('VITE_PUBLIC_ORIGIN debe ser el origen HTTPS público, sin ruta ni credenciales.')
  }
  const origin = parsed?.origin
  const title = 'Asociación Ecovida Animal · Adopta'
  const description = 'Adopta un perrito o gatito rescatado por la Asociación Ecovida Animal.'
  return {
    name: 'ecovida-public-metadata',
    transformIndexHtml() {
      if (!origin) return []
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: origin + '/' }, injectTo: 'head' },
        ...Object.entries({ type: 'website', title, description, url: origin + '/', image: origin + '/logo.png' })
          .map(([key, content]) => ({ tag: 'meta', attrs: { property: 'og:' + key, content }, injectTo: 'head' as const })),
      ]
    },
    generateBundle() {
      const robots = 'User-agent: *\nDisallow: /admin\n'
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots + (origin ? 'Sitemap: ' + origin + '/sitemap.xml\n' : '') })
      if (origin) this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + origin + '/</loc></url></urlset>\n',
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, cwd(), 'VITE_')
  const url = env.VITE_SUPABASE_URL
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (Boolean(url) !== Boolean(key) || (key && !isPublicKey(key))) {
    throw new Error('Configura la URL de Supabase junto con su clave publishable o anon.')
  }
  if (url) {
    const parsed = new URL(url)
    const hosted = parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co')
    const local = mode !== 'production' && ['localhost', '127.0.0.1'].includes(parsed.hostname) && ['http:', 'https:'].includes(parsed.protocol)
    if ((!hosted && !local) || parsed.pathname !== '/' || parsed.search || parsed.hash || parsed.username || parsed.password) {
      throw new Error('Usa la URL base de tu proyecto Supabase.')
    }
  }
  if (env.VITE_WHATSAPP && !/^[1-9]\d{7,14}$/.test(env.VITE_WHATSAPP)) {
    throw new Error('Configura VITE_WHATSAPP con el número internacional, solo dígitos.')
  }
  return { plugins: [publicMetadata(env.VITE_PUBLIC_ORIGIN)] }
})
