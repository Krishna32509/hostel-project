// src/pages/LoginPage.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Building2, LogIn, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate   = useNavigate()
  const [form, setForm]   = useState({ id: '', password: '', role: 'admin' })
  const [showPw, setShowPw] = useState(false)
  const [error, setError]  = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const user = await login(form.id, form.password, form.role)
      if(user.role==='admin') navigate('/dashboard'); else if(user.role==='staff') navigate('/staff-portal'); else navigate('/portal')
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check credentials.')
    } finally { setLoading(false) }
  }

  const DEMO = [
    { role: 'admin',   id: 'admin',       pass: 'admin123',   label: 'Admin' },
    { role: 'student', id: '1024030043',  pass: '1003',       label: 'Student' },
    { role: 'staff',   id: '1',           pass: 'staff1',     label: 'Staff' },
  ]

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', background: 'var(--navy)',
      position: 'relative', overflow: 'hidden'
    }}>
      {/* Background texture */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.04,
        backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
        backgroundSize: '32px 32px'
      }} />
      {/* Orange glow */}
      <div style={{
        position: 'absolute', width: 500, height: 500, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(232,100,26,0.25) 0%, transparent 70%)',
        top: -100, right: -100, pointerEvents: 'none'
      }} />

      {/* Left panel */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '60px 80px', position: 'relative', zIndex: 1
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 48 }}>
          <div style={{
            width: 48, height: 48, background: 'var(--accent)',
            borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Building2 size={26} color="#fff" />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 22, color: '#fff' }}>
              Hostel Management
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.08em' }}>
              THAPAR INSTITUTE OF ENGINEERING & TECHNOLOGY
            </div>
          </div>
        </div>

        <h1 style={{
          fontFamily: 'var(--font-display)', fontSize: 52, fontWeight: 800,
          color: '#fff', lineHeight: 1.1, marginBottom: 16
        }}>
          Welcome<br /><span style={{ color: 'var(--accent)' }}>Back.</span>
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 15, maxWidth: 340 }}>
          Centralized hostel room allocation & complaint management for TIET campus.
        </p>

        {/* Demo credentials */}
        <div style={{ marginTop: 48 }}>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.08em', marginBottom: 10 }}>
            DEMO CREDENTIALS
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {DEMO.map(d => (
              <button key={d.role} onClick={() => setForm({ id: d.id, password: d.pass, role: d.role })}
                style={{
                  background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                  color: 'rgba(255,255,255,0.7)', borderRadius: 6, padding: '7px 14px',
                  cursor: 'pointer', fontSize: 12.5, fontFamily: 'var(--font-body)',
                  transition: 'all .15s'
                }}>
                {d.label} → {d.id}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel – form */}
      <div style={{
        width: 440, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '40px 48px', position: 'relative', zIndex: 1
      }}>
        <div style={{
          background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20,
          padding: 40, width: '100%'
        }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: '#fff', marginBottom: 28 }}>
            Sign In
          </h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Role selector */}
            <div>
              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>
                ROLE
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['admin','student','staff'].map(r => (
                  <button type="button" key={r} onClick={() => setForm(f => ({ ...f, role: r }))}
                    style={{
                      flex: 1, padding: '9px 0', borderRadius: 6, cursor: 'pointer',
                      fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 500,
                      border: '1.5px solid',
                      borderColor: form.role === r ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                      background: form.role === r ? 'var(--accent-soft)' : 'transparent',
                      color: form.role === r ? 'var(--accent)' : 'rgba(255,255,255,0.4)',
                      transition: 'all .15s', textTransform: 'capitalize'
                    }}>
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* ID field */}
            <div>
              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>
                {form.role === 'admin' ? 'USERNAME' : form.role === 'student' ? 'STUDENT ID' : 'STAFF ID'}
              </label>
              <input value={form.id} onChange={e => setForm(f => ({ ...f, id: e.target.value }))}
                placeholder={form.role === 'admin' ? 'admin' : form.role === 'student' ? '1024030043' : '1'}
                style={{ background: 'rgba(255,255,255,0.06)', border: '1.5px solid rgba(255,255,255,0.1)', color: '#fff' }}
                required />
            </div>

            {/* Password */}
            <div>
              <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>
                PASSWORD
              </label>
              <div style={{ position: 'relative' }}>
                <input type={showPw ? 'text' : 'password'} value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1.5px solid rgba(255,255,255,0.1)', color: '#fff', paddingRight: 42 }}
                  required />
                <button type="button" onClick={() => setShowPw(p => !p)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)' }}>
                  {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>

            {error && (
              <div style={{ background: 'rgba(224,92,106,0.15)', border: '1px solid rgba(224,92,106,0.3)', borderRadius: 6, padding: '10px 14px', color: '#E05C6A', fontSize: 13 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading}
              style={{ justifyContent: 'center', padding: '12px', fontSize: 15, fontWeight: 600, marginTop: 4 }}>
              {loading ? 'Signing in…' : <><LogIn size={17} /> Sign In</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
