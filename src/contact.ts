export function waLink(phone: string, message = '') {
  return 'https://wa.me/' + phone.replace(/\D/g, '') + (message ? '?text=' + encodeURIComponent(message) : '')
}
