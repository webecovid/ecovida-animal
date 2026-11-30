import { defineConfig, loadEnv, type Plugin } from 'vite'
import { Buffer } from 'node:buffer'
import { existsSync } from 'node:fs'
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
  const formats: Record<string, [RegExp, string]> = {
    VITE_WHATSAPP: [/^[1-9]\d{7,14}$/, 'el número internacional, solo dígitos'],
    VITE_WHATSAPP_VOLUNTARIADO: [/^[1-9]\d{7,14}$/, 'el número internacional, solo dígitos'],
    VITE_YAPE: [/^9\d{8}$/, 'el celular de 9 dígitos'],
    VITE_PLIN: [/^9\d{8}$/, 'el celular de 9 dígitos'],
    VITE_CUENTA: [/^\d[\d-]{5,28}\d$/, 'dígitos y guiones'],
    VITE_CCI: [/^\d[\d-]{18,24}\d$/, 'los 20 dígitos del CCI, con o sin guiones'],
    VITE_QR_DONACION: [/^\/qr\/[a-z0-9-]+\.(png|webp)$/, 'una ruta /qr/archivo.png incluida en public/qr'],
  }
  for (const [name, [pattern, hint]] of Object.entries(formats)) {
    const value = env[name]?.trim()
    if (value && !pattern.test(value)) throw new Error(`Configura ${name} con ${hint}.`)
  }
  if (env.VITE_CCI && env.VITE_CCI.replace(/\D/g, '').length !== 20) throw new Error('El CCI debe tener 20 dígitos.')
  if (env.VITE_QR_DONACION && !existsSync(cwd() + '/public' + env.VITE_QR_DONACION.trim())) {
    throw new Error('El QR configurado no existe en public/qr.')
  }
  return { plugins: [publicMetadata(env.VITE_PUBLIC_ORIGIN)] }
})
