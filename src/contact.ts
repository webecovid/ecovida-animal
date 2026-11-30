import { config } from './siteConfig'

export const whatsapp = config.WHATSAPP.replace(/\D/g, '')
export const voluntariado = config.WHATSAPP_VOLUNTARIADO.replace(/\D/g, '')
export function waLink(phone: string, message = '') {
  return 'https://wa.me/' + phone + (message ? '?text=' + encodeURIComponent(message) : '')
}
