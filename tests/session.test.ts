import { test } from 'node:test'
import assert from 'node:assert/strict'
import { endSession, restoreSession, signIn } from '../src/auth/session.ts'

function browserStorage() {
  const entries = new Map<string, string>()
  return {
    entries,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value) },
    removeItem: (key: string) => { entries.delete(key) },
  }
}

test('acepta solo el usuario predeterminado y su contraseña', () => {
  const session = browserStorage()
  assert.equal(signIn('otro-usuario', '1234', session), false)
  assert.equal(signIn('eichibi', 'incorrecta', session), false)
  assert.equal(restoreSession(session), null)
  assert.equal(signIn('eichibi', '1234', session), true)
  assert.equal(restoreSession(session), 'eichibi')
  assert.deepEqual([...session.entries.values()], ['eichibi'])
})

test('cierra la sesión sin tocar otros datos del navegador', () => {
  const session = browserStorage()
  session.setItem('otro-dato', 'valor')
  signIn('eichibi', '1234', session)
  endSession(session)
  assert.equal(restoreSession(session), null)
  assert.equal(session.getItem('otro-dato'), 'valor')
})
