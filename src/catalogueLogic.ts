export const norm = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
export const list = (value: string) => value.split(',').map(item => item.trim()).filter(Boolean)
export const icon = (species: 'perro' | 'gato') => species === 'gato' ? '🐱' : '🐶'
export const isNone = (value: string) => /^(no|ninguno|ninguna|nada|-|n\/a)\.?$/i.test(value.trim())
export function ageGroup(age: string) {
  const normalized = norm(age)
  const number = parseFloat(normalized.replace(',', '.'))
  if (!Number.isFinite(number) || number < 0) return ''
  const years = normalized.includes('mes') ? number / 12 : normalized.includes('semana') ? number / 52 : number
  return years < 1 ? 'bebe' : years < 4 ? 'joven' : years < 8 ? 'adulto' : 'mayor'
}
