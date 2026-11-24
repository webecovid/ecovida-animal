import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const supabase = url && /^https?:\/\//.test(url) && key ? createClient(url, key) : null
export const storage = supabase?.storage.from('animal-photos')

export const statuses = {
  disponible: { label: 'Disponible', className: 'disp', order: 0 },
  proceso: { label: 'En proceso', className: 'proc', order: 1 },
  adoptado: { label: 'Adoptado', className: 'adop', order: 2 },
  oculto: { label: 'Oculto', className: 'adop', order: 3 },
}
export type Status = keyof typeof statuses
export type Draft = {
  nombre: string
  especie: 'perro' | 'gato'
  edad: string
  sexo: string
  tamano: string
  raza: string
  caracter: string
  historia: string
  salud: string
  enfermedades: string
  cuidados: string
  estado: Status
}
export type Animal = Draft & { id: string; fotos: string[]; creado: string; version: string }

export async function loadAnimals(admin: boolean) {
  if (!supabase) throw new Error('Falta configurar el catálogo de Ecovida Animal.')
  const animals: Animal[] = []
  const pageSize = 200
  for (let offset = 0; ; offset += pageSize) {
    let query = supabase.from('animals').select('*').order('creado', { ascending: false }).order('id')
    if (!admin) query = query.neq('estado', 'oculto')
    const { data, error } = await query.range(offset, offset + pageSize - 1)
    if (error) throw error
    animals.push(...data)
    if (data.length < pageSize) break
  }
  return animals.sort((a, b) => statuses[a.estado].order - statuses[b.estado].order)
}
