import { storage, supabase, type Animal, type Draft } from './animals'

const maxSize = 5 * 1024 * 1024
const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export async function preparePhoto(file: File): Promise<Blob> {
  if (!Object.hasOwn(extensions, file.type) || !file.size || file.size > maxSize) {
    throw new Error('Usa fotos JPG, PNG o WebP de hasta 5 MB.')
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('No se pudo abrir una de las fotos seleccionadas.')
  })
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No se pudo preparar la foto.')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, file.type, 0.86))
    if (!blob || !Object.hasOwn(extensions, blob.type) || blob.size > maxSize) {
      throw new Error('La foto procesada debe pesar como máximo 5 MB.')
    }
    return blob
  } finally {
    bitmap.close()
  }
}

async function removePhotos(paths: string[]) {
  if (!paths.length || !storage) return true
  try {
    const { data, error } = await storage.remove(paths)
    return !error && data?.length === paths.length
  } catch {
    return false
  }
}

export async function saveAnimal(id: string, draft: Draft, photos: (string | Blob)[], previous?: Animal) {
  if (!supabase || !storage) throw new Error('Falta configurar Supabase.')
  const staged: string[] = []
  const paths: string[] = []
  try {
    for (const photo of photos) {
      if (typeof photo === 'string') {
        paths.push(photo)
        continue
      }
      const path = id + '/' + crypto.randomUUID() + '.' + extensions[photo.type]
      staged.push(path)
      const { error } = await storage.upload(path, photo, { cacheControl: '60', upsert: false })
      if (error) throw new Error('No se pudo subir una de las fotografías.')
      paths.push(path)
    }
  } catch (error) {
    const cleaned = await removePhotos(staged)
    if (!cleaned) throw new Error('Falló la carga. Revisa en Supabase si quedaron fotos sin vincular.', { cause: error })
    throw error
  }
  const record = { ...draft, fotos: paths }
  const query = previous
    ? supabase.from('animals').update(record).eq('id', id).eq('version', previous.version)
    : supabase.from('animals').insert({ ...record, id })
  const { data, error } = await query.select().maybeSingle()
  // On an ambiguous result, retain uploads in case the record committed.
  if (error) throw new Error('No se pudo confirmar el guardado. Actualiza la lista y revisa si quedaron fotos sin vincular.')
  if (!data) {
    const cleaned = await removePhotos(staged)
    throw new Error('La ficha cambió en otra sesión. Actualiza la lista y vuelve a editarla.' +
      (cleaned ? '' : ' Revisa si quedaron fotos sin vincular.'))
  }
  const removed = previous?.fotos.filter(path => !paths.includes(path)) ?? []
  return removePhotos(removed)
}

export async function deleteAnimal(animal: Animal) {
  if (!supabase) throw new Error('Falta configurar Supabase.')
  const { data, error } = await supabase.from('animals').delete().eq('id', animal.id).eq('version', animal.version).select('id').maybeSingle()
  if (error) throw new Error('No se pudo confirmar la eliminación. Actualiza la lista antes de intentarlo otra vez.')
  if (!data) throw new Error('La ficha cambió en otra sesión. Actualiza la lista antes de eliminarla.')
  return removePhotos(animal.fotos)
}
