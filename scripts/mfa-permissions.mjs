import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGNw37GcJMQwqmFUw/DVAAD426YQxjNeogAAAABJRU5ErkJggg==', 'base64')
const animals = client => client.from('animals')
const photos = client => client.storage.from('animal-photos')
function ok(result) {
  assert.equal(Boolean(result.error), false, result.error?.code || result.error?.name)
  return result.data
}

export async function verifyPermissions({ anon, member, admin, revoke }) {
  const id = randomUUID()
  const path = id + '/' + randomUUID() + '.png'
  const download = async client => photos(client).download(path, { cacheNonce: randomUUID() })
  assert.equal(ok(await admin.rpc('is_shelter_admin')), true)
  assert.equal(ok(await member.rpc('is_shelter_admin')), false)
  ok(await animals(admin).insert({ id, nombre: 'Prueba MFA', especie: 'gato', estado: 'oculto' }))
  ok(await photos(admin).upload(path, png, { contentType: 'image/png' }))
  ok(await animals(admin).update({ fotos: [path] }).eq('id', id))
  for (const client of [anon, member]) {
    assert.deepEqual(ok(await animals(client).select('id').eq('id', id)), [])
    assert.ok((await download(client)).error)
  }
  ok(await animals(admin).update({ estado: 'disponible' }).eq('id', id))
  for (const client of [anon, member]) {
    assert.equal(ok(await animals(client).select('id').eq('id', id).single()).id, id)
    assert.equal(ok(await download(client)).size, png.length)
    assert.ok((await animals(client).insert({ nombre: 'Sin permiso', especie: 'gato' })).error)
    assert.ok((await photos(client).upload(id + '/' + randomUUID() + '.png', png, { contentType: 'image/png' })).error)
    const removed = await animals(client).delete().eq('id', id).select('id')
    assert.ok(removed.error || removed.data.length === 0)
    const photosRemoved = await photos(client).remove([path])
    assert.ok(photosRemoved.error || photosRemoved.data.length === 0)
  }
  const linked = await photos(admin).remove([path])
  assert.ok(linked.error || linked.data.length === 0)
  assert.equal(ok(await download(admin)).size, png.length)
  await verifyBackupRoundTrip(admin, id, path, download)
  await revoke()
  assert.equal(ok(await admin.rpc('is_shelter_admin')), false)
  assert.ok((await animals(admin).insert({ nombre: 'Revocado', especie: 'gato' })).error)
  assert.ok((await photos(admin).upload(id + '/' + randomUUID() + '.png', png, { contentType: 'image/png' })).error)
}

async function verifyBackupRoundTrip(admin, id, path, download) {
  const folder = await mkdtemp(join(tmpdir(), 'ecovida-backup-test-'))
  const hash = contents => createHash('sha256').update(contents).digest('hex')
  try {
    const { version: before, ...animal } = ok(await animals(admin).select('*').eq('id', id).single())
    const contents = Buffer.from(await ok(await download(admin)).arrayBuffer())
    const manifest = { animal, objects: [{ path, sha256: hash(contents) }] }
    await writeFile(join(folder, 'manifest.json'), JSON.stringify(manifest), { mode: 0o600 })
    await writeFile(join(folder, 'photo.png'), contents, { mode: 0o600 })
    ok(await animals(admin).delete().eq('id', id))
    assert.equal(ok(await photos(admin).remove([path])).length, 1)

    const restored = JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8'))
    const photo = await readFile(join(folder, 'photo.png'))
    assert.deepEqual(restored.animal.fotos, [restored.objects[0].path])
    assert.equal(hash(photo), restored.objects[0].sha256)
    ok(await photos(admin).upload(restored.objects[0].path, photo, { contentType: 'image/png' }))
    ok(await animals(admin).insert(restored.animal))
    const { version: after, ...record } = ok(await animals(admin).select('*').eq('id', id).single())
    assert.notEqual(after, before)
    assert.deepEqual(record, animal)
    assert.equal(hash(Buffer.from(await ok(await download(admin)).arrayBuffer())), hash(contents))
    ok(await animals(admin).delete().eq('id', id))
    assert.equal(ok(await photos(admin).remove([path])).length, 1)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}
