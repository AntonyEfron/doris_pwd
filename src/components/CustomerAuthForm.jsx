import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function CustomerAuthForm({ onSuccess, title }) {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      let nextUser = null
      if (mode === 'login') {
        nextUser = await login(email.trim(), password)
      } else {
        if (password.length < 8) {
          setError('Password must be at least 8 characters')
          setBusy(false)
          return
        }
        nextUser = await register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        })
      }
      if (onSuccess) onSuccess(nextUser)
    } catch (err) {
      const detail = err?.errors?.[0]?.message
      setError(detail || err.message || 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-card">
      <div className="auth-head">
        <h2>{title || (mode === 'login' ? 'Sign in' : 'Create account')}</h2>
        <p className="muted">
          {mode === 'login'
            ? 'Access your saved bag, addresses, and orders.'
            : 'Create a Doris account to place orders and track deliveries.'}
        </p>
      </div>

      <div className="auth-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={`chip ${mode === 'login' ? 'active' : ''}`}
          onClick={() => { setMode('login'); setError('') }}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          className={`chip ${mode === 'register' ? 'active' : ''}`}
          onClick={() => { setMode('register'); setError('') }}
        >
          Create Account
        </button>
      </div>

      {error && <div className="form-alert error">{error}</div>}

      <form onSubmit={handleSubmit} className="form">
        {mode === 'register' && (
          <>
            <input
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              autoComplete="name"
            />
            <input
              type="tel"
              placeholder="Phone number (optional)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
            />
          </>
        )}
        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <input
          type="password"
          placeholder={mode === 'register' ? 'Password (min 8 characters)' : 'Password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={mode === 'register' ? 8 : 1}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
        />
        <button className="btn wide" type="submit" disabled={busy}>
          {busy
            ? 'Please wait...'
            : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
        </button>
      </form>
    </div>
  )
}
