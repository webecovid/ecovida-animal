import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { setTimeout } from 'node:timers/promises'

const table = client => client.from('site_settings')
const change = (client, revision, settings) => client.rpc('update_site_settings', { p_revision: revision, p_settings: settings })
function ok(result) {
  assert.equal(Boolean(result.error), false, result.error?.code || result.error?.name)
  return result.data
}

export async function verifySettings({ anon, member, admin, userId, sql, factorId, secret, otp, setStage }) {
  const read = async () => ok(await table(anon).select('revision,settings').single())
  const begin = await read()
  setStage('permisos para configuración pública y auditoría privada')
  assert.match(userId, /^[a-f0-9-]{36}$/)
  for (const client of [anon, member, admin]) {
    assert.ok((await table(client).update({settings: {}}).eq('singleton', true)).error)
    assert.ok((await client.rpc('get_site_settings_history')).error)
    assert.ok((await change(client, begin.revision, begin.settings)).error)
  }
  sql("update private.admins set can_manage_site = true where user_id = '" + userId + "'")
  assert.equal(ok(await admin.rpc('can_manage_site_settings')), true)
  assert.equal((await change(admin, begin.revision, {WHATSAPP: 'x', unknown: 'x'})).error?.code, '22023')

  const png = 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGNw37GcJMQwqmFUw/DVAAD426YQxjNeogAAAABJRU5ErkJggg=='
  const manage = (api, subject, action, factor = null) => api.rpc('manage_shelter_staff',
    { p_user: subject, p_action: action, p_factor: factor })
  const subject = ok(await member.auth.getUser()).user.id
  assert.ok((await manage(member, subject, 'alta')).error)
  assert.equal((await manage(admin, userId, 'retirar')).error?.code, '42501')
  ok(await manage(admin, subject, 'alta'))
  assert.equal(ok(await member.rpc('is_shelter_admin')), false)
  assert.equal((await manage(admin, subject, 'aprobar', factorId)).error?.code, '22023')
  assert.ok((await member.rpc('shelter_staff')).error)
  const factor = ok(await member.auth.mfa.enroll({ factorType: 'totp' }))
  ok(await member.auth.mfa.challengeAndVerify({factorId: factor.id, code: otp(factor.totp.secret)}))
  ok(await manage(admin, subject, 'aprobar', factor.id))
  assert.equal(ok(await member.rpc('is_shelter_admin')), true)
  assert.equal(ok(await member.rpc('can_manage_site_settings')), false)
  ok(await manage(admin, subject, 'revocar'))
  assert.equal(ok(await member.rpc('is_shelter_admin')), false)
  ok(await manage(admin, subject, 'retirar'))
  const staff = ok(await admin.rpc('shelter_staff'))
  assert.ok(staff.history.some(e => e.subject === subject && e.actor === userId && e.action === 'retirar'))
  assert.ok(!staff.staff.some(s => s.id === subject))

  for (const invalid of [{CCI:'12'}, {QR_PNG:'invalid'}, {EMAIL:'invalid'}, {VOLUNTARIADO:'x'}, {PLIN:'0'}]) {
    assert.equal((await change(admin, begin.revision, invalid)).error?.code, '22023')
  }
  sql('update private.financial_alert_control set enabled = false where singleton')
  assert.equal((await change(admin, begin.revision, {QR_PNG:png, BANCO:userId})).error?.code, 'PT503')
  assert.deepEqual(await read(), begin)
  sql('update private.financial_alert_control set enabled = true where singleton')

  setStage('guardar y verificar registros de configuración')
  const first = ok(await change(admin, begin.revision, { ...begin.settings, BANCO:userId, YAPE_PLIN: '000000000', QR_PNG:png, PLIN:'000000009', EMAIL:'refugio@example.test', VOLUNTARIADO:'51000000009' }))
  setStage('verificar actor y valores de ambos snapshots')
  const old = ok(await admin.rpc('get_site_settings_history')).find(entry => entry.financial && entry.actor === userId && entry.current.BANCO === userId)
  assert.ok(old, 'Debe registrarse el cambio financiero de esta ejecución')
  assert.notEqual(first.revision, begin.revision)
  assert.deepEqual(old.previous, begin.settings)
  assert.deepEqual(old.current, first.settings)
  assert.equal(old.actor, userId)
  assert.match(old.id, /^[a-f0-9-]{36}$/)
  sql("do $$ begin if not exists(select 1 from private.financial_alerts where delivered_at is null and event_id='" + old.id + "') then raise exception 'aviso ausente'; end if; end $$")
  setStage('confirmación por el rol técnico en el entorno desechable')
  sql(`begin;
    grant ecovida_alert_sender to postgres;
    set local role ecovida_alert_sender;
    select private.ack_financial_alert('${old.id}'::uuid);
    reset role;
    do $$ begin
      if not exists(select 1 from private.financial_alerts where delivered_at is not null and event_id='${old.id}'::uuid) then
        raise exception 'acuse ausente';
      end if;
    end $$;
    rollback;`)
  setStage('obtener sesión de la prueba y envejecer evidencia local')
  const { session } = ok(await admin.auth.getSession())
  const sessionId = JSON.parse(Buffer.from(session.access_token.split('.')[1], 'base64url')).session_id
  assert.match(sessionId, /^[a-f0-9-]{36}$/)
  sql("update auth.mfa_amr_claims set updated_at = now() - interval '6 minutes' where session_id = '" + sessionId + "'")

  setStage('bloquear cambios financieros con TOTP antiguo')
  const second = ok(await change(admin, first.revision, { ...first.settings, WHATSAPP: first.settings.WHATSAPP === '51000000000' ? '51000000001' : '51000000000' }))
  assert.deepEqual((await read()).settings, second.settings)
  assert.equal((await manage(admin, subject, 'alta')).error?.code, 'PT403')
  for (const patch of [{QR_PNG:''}, {PLIN:'000000008'}, {CCI:'0'.repeat(20)}]) {
    assert.equal((await change(admin, second.revision, {...second.settings, ...patch})).error?.code, 'PT403')
  }
  const financial = { ...second.settings, YAPE_PLIN: '000000001' }
  assert.equal((await change(admin, first.revision, financial)).error?.code, '40001')
  assert.equal((await change(admin, second.revision, financial)).error?.code, 'PT403')

  setStage('revalidar TOTP real y restaurar una versión')
  await setTimeout(30100 - (Date.now() % 30000))
  ok(await admin.auth.mfa.challengeAndVerify({ factorId, code: otp(secret) }))
  const third = ok(await change(admin, second.revision, financial))
  assert.deepEqual((await read()).settings, third.settings)
  const updated = ok(await change(admin, third.revision, begin.settings))
  assert.deepEqual(updated.settings, begin.settings)
  assert.deepEqual((await read()).settings, begin.settings)
  const entries = ok(await admin.rpc('get_site_settings_history'))
  assert.deepEqual(entries[0].current, begin.settings)
  assert.deepEqual(entries[0].previous, third.settings)
  assert.equal(entries[0].financial, true)
  sql('update private.financial_alert_control set enabled = false where singleton')
}
