import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { EyeIcon, EyeOffIcon } from '../components/AdminIcons'
import { AlertBanner } from '../components/AdminUI'

export default function AdminLogin() {
  const { login, logout, isAuthenticated, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const redirectTo = location.state?.from || '/admin/products'

  if (isAuthenticated && isAdmin) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const loggedInUser = await login(email.trim(), password)
      if (loggedInUser?.role !== 'admin') {
        await logout()
        setError('This account does not have admin privileges.')
        return
      }
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message || 'Login failed. Check your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-login-wrap">
      <form className="admin-login-card" onSubmit={handleSubmit}>
        <div className="admin-brand">
          <img src="/logo.png" alt="Doris" />
          <span className="admin-brand-tag">Admin</span>
        </div>

        <div>
          <h1 style={{ fontSize: 26, marginBottom: 4 }}>Store Administration</h1>
          <p className="muted" style={{ fontSize: 13.5 }}>
            Sign in to manage products, inventory, orders, and store counter giveaways.
          </p>
        </div>

        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

        <div className="admin-field">
          <label htmlFor="admin-email">Email</label>
          <input
            id="admin-email"
            className="admin-input"
            type="email"
            required
            autoComplete="email"
            placeholder="admin@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="admin-field">
          <label htmlFor="admin-password">Password</label>
          <div className="admin-input-group">
            <input
              id="admin-password"
              className="admin-input"
              style={{ paddingRight: 44 }}
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="admin-input-clear"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOffIcon width={16} height={16} /> : <EyeIcon width={16} height={16} />}
            </button>
          </div>
        </div>

        <button className="admin-btn admin-btn-full" type="submit" disabled={submitting}>
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>

        <Link to="/" className="link" style={{ textAlign: 'center' }}>
          ← Back to Doris Storefront
        </Link>
      </form>
    </div>
  )
}
