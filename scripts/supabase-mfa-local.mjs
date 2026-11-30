import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import console from 'node:console'
import { createHmac, randomUUID } from 'node:crypto'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { URL } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import { verifyPermissions } from './mfa-permissions.mjs'
import { verifySettings } from './site-settings-permissions.mjs'

const stack = 'ecovida-v11-auth'
const apiUrl = 'http://127.0.0.1:55421'
let stage = 'validar configuración local'

function ok({ data, error }) {
  assert.equal(Boolean(error), false, error?.code || error?.name)
  return data
}

function otp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let accumulator = 0
  let bits = 0
  const bytes = []
  for (const char of secret.replace(/=+$/, '').toUpperCase()) {
    const value = alphabet.indexOf(char)
    assert.ok(value >= 0)
    accumulator = (accumulator << 5) | value
    bits += 5
    if (bits >= 8) {
      bits -= 8
      bytes.push((accumulator >>> bits) & 255)
    }
  }
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)))
  const mac = createHmac('sha1', Buffer.from(bytes)).update(counter).digest()
  return String((mac.readUInt32BE(mac.at(-1) & 15) & 0x7fffffff) % 1000000).padStart(6, '0')
}

function sql(statement) {
  execFileSync('docker', ['exec', '-i', 'supabase_db_' + stack, 'psql', '-X', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres'], {
    input: statement, stdio: ['pipe', 'ignore', 'pipe'],
  })
}

function uuid(value) {
  assert.match(value, /^[a-f0-9-]{36}$/i)
  return "'" + value + "'"
}

try {
  const [cli, project, mode] = process.argv.slice(2)
  assert.ok(cli && project)
  const info = JSON.parse(execFileSync(cli, ['status', '-o', 'json'], { cwd: project, env: { ...process.env, DO_NOT_TRACK: '1' }, stdio: ['ignore', 'pipe', 'pipe'] }))
  assert.equal(new URL(info.API_URL).port, '55421')
  assert.ok(['127.0.0.1', 'localhost'].includes(new URL(info.API_URL).hostname))
  assert.ok(info.ANON_KEY && info.SERVICE_ROLE_KEY)
  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  const management = createClient(apiUrl, info.SERVICE_ROLE_KEY, options)
  const anon = createClient(apiUrl, info.ANON_KEY, options)
  const clients = []
  for (const role of ['admin', 'member']) {
    stage = 'crear e iniciar sesión: ' + role
    const email = role + '-' + randomUUID() + '@example.test'
    const password = randomUUID() + 'Aa!0'
    ok(await management.auth.admin.createUser({ email, password, email_confirm: true }))
    const client = createClient(apiUrl, info.ANON_KEY, options)
    const { user } = ok(await client.auth.signInWithPassword({ email, password }))
    clients.push({ client, user, email, password })
  }
  const [{ client: admin, user, email, password }, { client: member }] = clients
  sql('insert into private.admins (user_id) values (' + uuid(user.id) + ')')
  stage = 'comprobar elegibilidad y denegar AAL1'
  assert.equal(ok(await admin.rpc('can_enroll_shelter_mfa')), true)
  assert.equal(ok(await member.rpc('can_enroll_shelter_mfa')), false)
  assert.ok((await anon.rpc('can_enroll_shelter_mfa')).error)
  assert.equal(ok(await admin.rpc('is_shelter_admin')), false)
  assert.ok((await admin.from('animals').insert({ nombre: 'AAL1', especie: 'gato' })).error)
  assert.ok((await admin.schema('private').from('admins').update({ approved_totp_factor_id: randomUUID() }).eq('user_id', user.id)).error)

  stage = 'enrolar y verificar TOTP real sin aprobarlo'
  const { id: factorId, totp } = ok(await admin.auth.mfa.enroll({ factorType: 'totp' }))
  ok(await admin.auth.mfa.challengeAndVerify({ factorId, code: otp(totp.secret) }))
  assert.equal(ok(await admin.auth.mfa.getAuthenticatorAssuranceLevel()).currentLevel, 'aal2')
  assert.equal(ok(await admin.rpc('is_shelter_admin')), false)

  stage = 'aprobar factor verificado y comprobar catálogo y Storage'
  const revoke = async () => sql('update private.admins set approved_totp_factor_id = null where user_id = ' + uuid(user.id))
  sql('update private.admins set approved_totp_factor_id = ' + uuid(factorId) + ' where user_id = ' + uuid(user.id))
  assert.equal(ok(await admin.rpc('can_enroll_shelter_mfa')), false)
  if (mode === '--settings') {
    await verifySettings({ anon, member, admin, userId: user.id, sql, factorId, secret: totp.secret, otp, setStage: value => { stage = value } })
    await revoke()
    ok(await admin.auth.signOut({ scope: 'local' }))
    ok(await member.auth.signOut({ scope: 'local' }))
    console.log('PASÓ: permisos, validación, historial, conflicto, TOTP reciente y restauración de configuración.')
  } else {
    await verifyPermissions({ anon, member, admin, revoke })
    stage = 'comprobar revocación, recuperación y cierre de sesión'
    assert.equal(ok(await admin.rpc('is_shelter_admin')), false)
    assert.equal(ok(await admin.rpc('can_enroll_shelter_mfa')), true)
    ok(await management.auth.admin.mfa.deleteFactor({ id: factorId, userId: user.id }))
    ok(await admin.auth.signOut({ scope: 'local' }))
    ok(await admin.auth.signInWithPassword({ email, password }))
    const replacement = ok(await admin.auth.mfa.enroll({ factorType: 'totp' }))
    assert.notEqual(replacement.id, factorId)
    ok(await admin.auth.mfa.challengeAndVerify({ factorId: replacement.id, code: otp(replacement.totp.secret) }))
    assert.equal(ok(await admin.rpc('is_shelter_admin')), false)
    sql('update private.admins set approved_totp_factor_id = ' + uuid(replacement.id) + ' where user_id = ' + uuid(user.id))
    assert.equal(ok(await admin.rpc('is_shelter_admin')), true)
    ok(await admin.auth.signOut({ scope: 'local' }))
    assert.equal(ok(await admin.auth.getSession()).session, null)
    ok(await member.auth.signOut({ scope: 'local' }))
    console.log('PASÓ: Auth TOTP real, aprobación, catálogo, RLS, Storage, respaldo/restauración, revocación y cierre de sesión.')
  }
} catch (error) {
  const suffix = error?.code ? ' (' + error.code + ')' : ''
  console.error('Falló MFA local en: ' + stage + suffix)
  process.exitCode = 1
}
