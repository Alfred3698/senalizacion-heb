import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { signIn } from './session'

export function Login({ onAuthenticated }: { onAuthenticated: (username: string) => void }) {
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => { heading.current?.focus() }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const username = String(form.get('username') ?? '').trim().toLowerCase()
    const password = String(form.get('password') ?? '')
    try {
      if (signIn(username, password)) onAuthenticated(username)
      else setError('El usuario o la contraseña no coinciden.')
    } catch {
      setError('No se pudo guardar la sesión. Habilita el almacenamiento del navegador e intenta de nuevo.')
    }
  }

  return <div className="auth-layout">
    <aside className="auth-brand">
      <img src="/pse.png" alt="PSE" />
      <p>Proceso de Señalización Eficiente</p>
      <span>Artículos sin inventario</span>
    </aside>
    <main className="auth-main">
      <section className="auth-section" aria-labelledby="auth-title">
        <h1 id="auth-title" tabIndex={-1} ref={heading}>Iniciar sesión</h1>
        <p>Accede a la carga, revisión y señalización de artículos.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Usuario<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required /></label>
          <div className="auth-field">
            <label htmlFor="auth-password">Contraseña</label>
            <span className="password-field">
              <input id="auth-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required />
              <button className="icon-btn" type="button" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </span>
          </div>
          {error && <p className="notice error" role="alert">{error}</p>}
          <button className="btn primary" type="submit">Entrar<ArrowRight size={17} /></button>
        </form>
      </section>
    </main>
  </div>
}
