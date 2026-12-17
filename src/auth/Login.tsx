import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { signIn } from './session'

export function Login({ onAuthenticated }: { onAuthenticated: (username: string) => void }) {
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const passwordInput = useRef<HTMLInputElement>(null)

  useEffect(() => { heading.current?.focus() }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const username = String(form.get('username') ?? '').trim().toLowerCase()
    const password = String(form.get('password') ?? '')
    try {
      if (signIn(username, password)) onAuthenticated(username)
      else {
        setError('El usuario o la contraseña no coinciden.')
        passwordInput.current?.select()
      }
    } catch {
      setError('No se pudo guardar la sesión. Habilita el almacenamiento del navegador e intenta de nuevo.')
    }
  }

  return <div className="auth-layout">
    <main className="auth-main">
      <section className="auth-section" aria-labelledby="auth-title">
        <img className="auth-logo" src="/heb-logo.png" alt="H-E-B" width="496" height="168" />
        <h1 id="auth-title" tabIndex={-1} ref={heading}>Señalización en tienda</h1>
        <p>Inicia sesión para cargar, revisar y señalizar artículos sin inventario.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Usuario<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required /></label>
          <div className="auth-field">
            <label htmlFor="auth-password">Contraseña</label>
            <span className="password-field">
              <input id="auth-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required aria-invalid={Boolean(error)} aria-describedby={error ? 'auth-error' : undefined} ref={passwordInput} />
              <button className="icon-btn" type="button" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </span>
            {error && <p className="auth-error" id="auth-error" role="alert">{error}</p>}
          </div>
          <button className="btn primary" type="submit">Entrar<ArrowRight size={17} /></button>
        </form>
      </section>
    </main>
    <div className="auth-brand">
      <svg role="img" aria-label="H-E-B" viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice">
        <image href="/heb-logo.png" x="194.5" y="380.7" width="411.7" height="139.4" />
        <text x="593.8" y="507" textAnchor="middle" dominantBaseline="central">®</text>
      </svg>
    </div>
  </div>
}
