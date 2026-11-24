import { config } from './siteConfig'

export const whatsapp = config.WHATSAPP.replace(/\D/g, '')
export function waLink(message = '') {
  return 'https://wa.me/' + whatsapp + (message ? '?text=' + encodeURIComponent(message) : '')
}
