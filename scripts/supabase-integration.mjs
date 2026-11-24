import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import console from 'node:console'
import { randomUUID } from 'node:crypto'
import process, { env } from 'node:process'
import { createClient } from '@supabase/supabase-js'

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key,
  TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD, TEST_MEMBER_EMAIL, TEST_MEMBER_PASSWORD,
} = env
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGNw37GcJMQwqmFUw/DVAAD426YQxjNeogAAAABJRU5ErkJggg==', 'base64')
const fixture = { id: randomUUID(), especie: 'perro', estado: 'oculto' }
const photo = fixture.id + '/' + randomUUID() + '.png'
const deniedPhoto = fixture.id + '/' + randomUUID() + '.png'
const clients = []
let admin
let stage = 'Leer la configuración local'
let cleanup = false

function client() {
  const api = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
  clients.push(api)
  return api
}

function ok(result) {
  assert.equal(Boolean(result.error), false)
  return result.data
}

function denied(result) {
  assert.ok(result.error || (Array.isArray(result.data) && result.data.length === 0))
}

const animals = api => api.from('animals')
const photos = api => api.storage.from('animal-photos')

try {
  if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key ?? '') ||
    ![TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD, TEST_MEMBER_EMAIL, TEST_MEMBER_PASSWORD].every(Boolean) ||
    TEST_ADMIN_EMAIL?.trim().toLowerCase() === TEST_MEMBER_EMAIL?.trim().toLowerCase()) {
    console.error('Completa .env.local y .env.integration.local con dos cuentas distintas y la clave publishable del proyecto.')
    process.exitCode = 2
  } else {
    const anon = client()
    admin = client()
    const member = client()

    stage = 'Autenticar y comprobar la autorización de ambas cuentas'
    const adminLogin = ok(await admin.auth.signInWithPassword({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD }))
    const memberLogin = ok(await member.auth.signInWithPassword({ email: TEST_MEMBER_EMAIL, password: TEST_MEMBER_PASSWORD }))
    assert.notEqual(adminLogin.user.id, memberLogin.user.id)
    assert.equal(ok(await admin.rpc('is_shelter_admin')), true)
    assert.equal(ok(await member.rpc('is_shelter_admin')), false)
    assert.ok((await anon.rpc('is_shelter_admin')).error)

    stage = 'Crear una ficha oculta y subir una foto de prueba'
    cleanup = true
    ok(await animals(admin).insert({ ...fixture, nombre: 'Integración ' + fixture.id }))
    ok(await photos(admin).upload(photo, png, { contentType: 'image/png' }))
    const saved = ok(await animals(admin).update({ fotos: [photo] }).eq('id', fixture.id).select('version').single())
    assert.ok(saved.version)
    assert.equal((await ok(await photos(admin).download(photo)).arrayBuffer()).byteLength, png.length)
    assert.equal(ok(await animals(anon).select('id').eq('id', fixture.id)).length, 0)
    assert.equal(ok(await animals(member).select('id').eq('id', fixture.id)).length, 0)
    assert.ok((await photos(anon).download(photo)).error)
    assert.ok((await photos(member).download(photo)).error)

    stage = 'Verificar lectura pública y rechazar modificaciones sin permiso'
    const visible = ok(await animals(admin).update({ estado: 'proceso' }).eq('id', fixture.id).eq('version', saved.version).select('version').single())
    assert.notEqual(visible.version, saved.version)
    for (const api of [anon, member]) {
      assert.equal(ok(await animals(api).select('estado').eq('id', fixture.id).single()).estado, 'proceso')
      assert.equal((await ok(await photos(api).download(photo)).arrayBuffer()).byteLength, png.length)
      denied(await animals(api).update({ estado: 'adoptado' }).eq('id', fixture.id).select('id'))
      denied(await animals(api).delete().eq('id', fixture.id).select('id'))
      const probe = { ...fixture, id: randomUUID(), nombre: 'Prueba de alta sin permiso' }
      const inserted = await animals(api).insert(probe)
      if (!inserted.error) {
        ok(await animals(admin).delete().eq('id', probe.id))
        assert.fail('Alta sin permiso aceptada')
      }
      assert.ok((await photos(api).upload(deniedPhoto, png, { contentType: 'image/png' })).error)
      denied(await photos(api).remove([photo]))
    }

    stage = 'Eliminar la ficha de prueba'
    assert.equal(ok(await animals(admin).delete().eq('id', fixture.id).eq('version', visible.version).select('id').single()).id, fixture.id)
    assert.equal(ok(await animals(admin).select('id').eq('id', fixture.id)).length, 0)
    stage = 'Eliminar la foto de prueba'
    const removed = ok(await photos(admin).remove([photo]))
    assert.equal(removed.length, 1)
    stage = 'Verificar que el objeto se eliminó de Storage'
    const remaining = ok(await photos(admin).list(fixture.id))
    assert.equal(remaining.some(object => object.name === photo.split('/')[1]), false)
    cleanup = false
  }
} catch {
  console.error('Falló la integración en el paso: ' + stage + '.')
  process.exitCode = 1
} finally {
  if (cleanup) {
    try {
      ok(await animals(admin).delete().eq('id', fixture.id))
      ok(await photos(admin).remove([photo, deniedPhoto]))
    } catch {
      console.error('Revisa la limpieza de la ficha de prueba ' + fixture.id + ' y su carpeta de Storage.')
      process.exitCode = 1
    }
  }
  for (const api of clients) {
    try {
      ok(await api.auth.signOut({ scope: 'local' }))
      assert.equal(ok(await api.auth.getSession()).session, null)
    } catch {
      console.error('Falló la comprobación de cierre de sesión.')
      process.exitCode = 1
    }
  }
}
if (!process.exitCode && clients.length) console.log('Integración real verificada: Auth, catálogo, RLS, Storage y cierre de sesión.')
