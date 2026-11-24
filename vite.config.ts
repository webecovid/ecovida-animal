import { defineConfig, loadEnv } from 'vite'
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
  return {}
})
