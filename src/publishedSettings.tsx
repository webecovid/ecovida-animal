import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './animals'
import { config } from './siteConfig'

export const siteFields = [
  ['WHATSAPP','WhatsApp de adopciones'], ['VOLUNTARIADO','WhatsApp de voluntariado'], ['EMAIL','Correo de contacto'], ['INSTAGRAM','Instagram'], ['FACEBOOK','Facebook'], ['TIKTOK','TikTok'],
  ['YAPE_PLIN','Yape'], ['PLIN','Plin'], ['QR_PNG','QR de donación'], ['YAPE_TITULAR','Titular de Yape / Plin'], ['BANCO','Banco'],
  ['CUENTA','Cuenta'], ['CCI','CCI'], ['CUENTA_TITULAR','Titular de cuenta'],
] as const
export type SiteKey = (typeof siteFields)[number][0]
export type SiteValues = Partial<Record<SiteKey, string>>
export type SiteRecord = { revision: string; settings: SiteValues }
const unavailable = Object.fromEntries(siteFields.map(([key]) => [key, ''])) as Record<SiteKey, string>
const Settings = createContext(unavailable)
export function siteValues(settings: SiteValues): Record<SiteKey, string> {
  const defaults: SiteValues = {
    WHATSAPP: config.WHATSAPP, INSTAGRAM: config.INSTAGRAM,
    FACEBOOK: config.FACEBOOK, TIKTOK: config.TIKTOK,
    VOLUNTARIADO: settings.WHATSAPP ?? config.WHATSAPP,
  }
  return Object.fromEntries(siteFields.map(([key]) => [key, settings[key] ?? defaults[key] ?? ''])) as Record<SiteKey, string>
}
export async function readSettings(): Promise<SiteRecord> {
  if (!supabase) throw new Error('Falta configurar el servicio.')
  const { data, error } = await supabase.from('site_settings').select('revision,settings').single()
  if (error) throw error
  return data
}
export function usePublishedSettings() { return useContext(Settings) }
export function PublishedSettings({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(unavailable)
  useEffect(() => {
    let active = true
    void readSettings().then(record => {
      if (active) setSettings(siteValues(record.settings))
    }, () => {})
    return () => { active = false }
  }, [])
  return <Settings.Provider value={settings}>{children}</Settings.Provider>
}
