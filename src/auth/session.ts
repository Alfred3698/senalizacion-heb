import type { Role } from '../inventory/model.ts'

export const roles = ['BDM', 'Integridad', 'Etiquetas'] as const satisfies readonly Role[]
type Session = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const sessionKey = 'pse-demo-session-v1'
const demoUser = 'eichibi'
const demoPassword = '1234'

export function restoreSession(session?: Session): string | null {
  try {
    return (session ?? sessionStorage).getItem(sessionKey) === demoUser ? demoUser : null
  } catch {
    return null
  }
}

export function signIn(username: string, password: string, session: Session = sessionStorage): boolean {
  if (username.trim().toLowerCase() !== demoUser || password !== demoPassword) return false
  session.setItem(sessionKey, demoUser)
  return true
}

export function endSession(session: Session = sessionStorage) {
  session.removeItem(sessionKey)
}
