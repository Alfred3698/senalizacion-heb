import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { signIn } from './session'
import { AppLockup } from '../components/AppLockup'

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
    <header className="masthead">
      <div className="masthead-inner">
        <AppLockup />
        <span className="product-name">Proceso de Señalización Eficiente</span>
      </div>
    </header>
    <main className="auth-main">
      <div className="auth-products" aria-hidden="true" />
      <section className="auth-section" aria-labelledby="auth-title">
        <span className="eyebrow">Inicio de sesión</span>
        <h1 id="auth-title" tabIndex={-1} ref={heading}>Señalización en tienda</h1>
        <p>Carga, revisa y señaliza artículos sin inventario.</p>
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
  </div>
}
