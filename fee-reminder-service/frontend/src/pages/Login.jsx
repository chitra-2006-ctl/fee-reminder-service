import React, { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(username, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not sign in. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-screen">
      <div className="login-panel">
        <div className="login-mark">FR</div>
        <h1 className="login-title">Fee Reminder Service</h1>
        <p className="login-sub">Sign in to the reminder &amp; notification console.</p>

        <form onSubmit={handleSubmit} className="login-form">
          <label className="field">
            <span>Username</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>

          {error && <div className="form-error">{error}</div>}

          <button className="btn-primary btn-block" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="login-hint">
          Demo admin: <code>admin / admin123</code> &nbsp;·&nbsp; Demo staff: <code>staff / staff123</code>
        </div>
      </div>
      <div className="login-side" aria-hidden="true">
        <div className="login-side-slip">
          <div className="slip-perforation" />
          <div className="slip-side-line">FEE RECEIPT</div>
          <div className="slip-side-line small">TUITION · TRANSPORT · EXAM · LIBRARY</div>
          <div className="slip-side-divider" />
          <div className="slip-side-row"><span>Status</span><span>Reminded on time</span></div>
          <div className="slip-side-row"><span>Channel</span><span>Email · SMS</span></div>
          <div className="slip-side-row"><span>Engine</span><span>Automated schedule</span></div>
        </div>
      </div>
    </div>
  )
}
