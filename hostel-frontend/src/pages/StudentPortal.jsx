import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { BedDouble, MessageSquarePlus, LogOut, Building2, Clock, CheckCircle } from 'lucide-react'
import api from '../api/client'

const COMP_TYPES = ['Electrical','Plumbing','Carpentry','Cleanliness','Network','Other']

const BADGE_MAP = {
  'Pending':     'badge-pending',
  'Assigned':    'badge-assigned',
  'In Progress': 'badge-progress',
  'Resolved':    'badge-resolved',
  'Closed':      'badge-closed',
}

function NewComplaintForm({ studentId, onSaved }) {
  const [type, setType] = useState('Electrical')
  const [desc, setDesc] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  const submit = async (e) => {
    e.preventDefault(); setSaving(true); setMsg('')
    try {
      await api.post('/complaints', { student_id: studentId, complaint_type: type, description: desc })
      setDesc(''); setMsg('✅ Complaint submitted! Staff has been auto-assigned.')
      onSaved()
    } catch (err) { setMsg('❌ ' + (err.response?.data?.message || 'Failed to submit.')) }
    finally { setSaving(false) }
  }

  const inp = { width:'100%', padding:'9px 12px', border:'1.5px solid #E4E8EF', borderRadius:6, fontSize:14, fontFamily:'inherit', outline:'none', background:'#fff', color:'#0D1B2A', boxSizing:'border-box' }

  return (
    <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:12 }}>
      <div>
        <label style={{ fontSize:12, color:'var(--text-muted)', display:'block', marginBottom:5 }}>COMPLAINT TYPE</label>
        <select value={type} onChange={e => setType(e.target.value)} style={inp}>
          {COMP_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
      </div>
      <div>
        <label style={{ fontSize:12, color:'var(--text-muted)', display:'block', marginBottom:5 }}>DESCRIPTION</label>
        <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3}
          placeholder="Describe the issue clearly…" required style={{ ...inp, resize:'vertical' }} />
      </div>
      {msg && (
        <div style={{ padding:'10px 14px', borderRadius:6, fontSize:13,
          background:msg.startsWith('✅')?'#E8F5E9':'#FFEBEE',
          color:msg.startsWith('✅')?'#2E7D32':'var(--danger)' }}>
          {msg}
        </div>
      )}
      <button type="submit" disabled={saving || !desc.trim()}
        style={{ padding:'9px 18px', borderRadius:6, border:'none', background:'#E8641A', color:'#fff', cursor:'pointer', fontSize:14, fontWeight:600, alignSelf:'flex-start', display:'flex', alignItems:'center', gap:6 }}>
        {saving ? 'Submitting…' : '📝 Submit Complaint'}
      </button>
    </form>
  )
}

export default function StudentPortal() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [room, setRoom]             = useState(null)
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading]       = useState(true)
  const [resolving, setResolving]   = useState(null)

  const loadData = () => {
    Promise.all([
      api.get(`/students/${user.student_id}/room`),
      api.get(`/students/${user.student_id}/complaints`),
    ]).then(([r, c]) => {
      setRoom(r.data.data)
      setComplaints(c.data.data)
    }).finally(() => setLoading(false))
  }

  useEffect(loadData, [user.student_id])

  const markResolved = async (complaintId) => {
    setResolving(complaintId)
    try {
      await api.put(`/complaints/${complaintId}/resolve`)
      loadData()
    } catch(e) { alert(e.response?.data?.message || 'Failed to mark resolved.') }
    finally { setResolving(null) }
  }

  const handleLogout = () => { logout(); navigate('/login') }
  const openCount = complaints.filter(c => !['Resolved','Closed'].includes(c.comp_status)).length

  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', color:'var(--text-muted)' }}>
      Loading your portal…
    </div>
  )

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)' }}>
      <nav style={{ background:'var(--navy)', borderBottom:'1px solid var(--navy-border)', padding:'0 36px', display:'flex', alignItems:'center', justifyContent:'space-between', height:64 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div style={{ width:34, height:34, background:'var(--accent)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Building2 size={18} color="#fff" />
          </div>
          <div>
            <div style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:14, color:'#fff' }}>HMS Student Portal</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)' }}>Thapar Institute</div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:13.5, fontWeight:600, color:'#fff' }}>{user.name}</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)' }}>{user.student_id}</div>
          </div>
          <button onClick={handleLogout} className="btn btn-ghost" style={{ color:'rgba(255,255,255,0.5)', borderColor:'rgba(255,255,255,0.1)', fontSize:13 }}>
            <LogOut size={14}/> Logout
          </button>
        </div>
      </nav>

      <div style={{ maxWidth:900, margin:'0 auto', padding:'36px 24px' }}>
        <div style={{ marginBottom:28 }}>
          <h1 style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:800 }}>
            Hello, {user.name.split(' ')[0]} 👋
          </h1>
          <p style={{ color:'var(--text-muted)', fontSize:14, marginTop:4 }}>Your hostel information for academic year 2025–26</p>
        </div>

        {/* Room card */}
        <div style={{ marginBottom:22, borderRadius:16, padding:28, overflow:'hidden',
          background: room?.error ? 'var(--surface)' : 'linear-gradient(135deg, var(--navy) 0%, var(--navy-light) 100%)',
          border: room?.error ? '1px solid var(--border)' : 'none',
          boxShadow: 'var(--shadow-md)'
        }}>
          {room?.error ? (
            <div style={{ display:'flex', alignItems:'center', gap:12, color:'var(--text-muted)' }}>
              <BedDouble size={28} />
              <div>
                <div style={{ fontWeight:600, fontSize:16 }}>No Room Allocated</div>
                <div style={{ fontSize:13 }}>Please contact the hostel office.</div>
              </div>
            </div>
          ) : (
            <div style={{ display:'flex', alignItems:'center', gap:24, flexWrap:'wrap' }}>
              <div style={{ width:64, height:64, background:'var(--accent)', borderRadius:16, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <BedDouble size={32} color="#fff" />
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:12, color:'rgba(255,255,255,0.45)', letterSpacing:'0.07em', marginBottom:4 }}>YOUR ROOM</div>
                <div style={{ fontFamily:'var(--font-display)', fontSize:32, fontWeight:800, color:'#fff', lineHeight:1 }}>{room?.room}</div>
                <div style={{ fontSize:14, color:'rgba(255,255,255,0.7)', marginTop:6 }}>{room?.hostel} · Floor {room?.floor}</div>
              </div>
              <div style={{ textAlign:'right' }}>
                <div style={{ fontSize:11.5, color:'rgba(255,255,255,0.45)', marginBottom:4 }}>ALLOCATED ON</div>
                <div style={{ fontSize:14, fontWeight:600, color:'rgba(255,255,255,0.85)' }}>{room?.alloc_date?.slice(0,10)}</div>
              </div>
            </div>
          )}
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:22, alignItems:'start' }}>
          {/* File complaint */}
          <div className="card" style={{ padding:24 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:20 }}>
              <MessageSquarePlus size={18} color="var(--accent)" />
              <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:17, margin:0 }}>File a Complaint</h2>
            </div>
            {room?.error
              ? <p style={{ color:'var(--text-muted)', fontSize:13.5 }}>You need a room allocation before filing a complaint.</p>
              : <NewComplaintForm studentId={user.student_id} onSaved={loadData} />
            }
          </div>

          {/* My complaints */}
          <div className="card" style={{ padding:24 }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <Clock size={18} color="var(--info)" />
                <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:17, margin:0 }}>My Complaints</h2>
              </div>
              {openCount > 0 && <span className="badge badge-pending">{openCount} open</span>}
            </div>

            {complaints.length === 0 ? (
              <div style={{ textAlign:'center', padding:'30px 0', color:'var(--text-muted)', fontSize:13.5 }}>No complaints filed yet.</div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {complaints.map(c => (
                  <div key={c.complaint_id} style={{ padding:'14px 16px', borderRadius:10, border:'1.5px solid var(--border)', background:'var(--surface-2)' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:6 }}>
                      <span style={{ fontWeight:600, fontSize:13.5 }}>{c.complaint_type}</span>
                      <span className={`badge ${BADGE_MAP[c.comp_status]||'badge-closed'}`}>{c.comp_status}</span>
                    </div>
                    <div style={{ fontSize:13, color:'var(--text-secondary)', marginBottom:6 }}>{c.description}</div>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: c.comp_status==='In Progress'?10:0 }}>
                      <div style={{ fontSize:12, color:'var(--text-muted)' }}>{c.date_reported?.slice(0,10)}</div>
                      {c.assigned_staff && <div style={{ fontSize:12, color:'var(--info)' }}>👷 {c.assigned_staff}</div>}
                    </div>
                    {/* Student can mark resolved when staff has marked In Progress */}
                    {c.comp_status === 'In Progress' && (
                      <button onClick={() => markResolved(c.complaint_id)}
                        disabled={resolving === c.complaint_id}
                        style={{ width:'100%', padding:'8px', borderRadius:6, border:'none', background:'var(--success)', color:'#fff', cursor:'pointer', fontSize:13, fontWeight:600, marginTop:8 }}>
                        {resolving===c.complaint_id ? 'Marking…' : '✅ Mark as Resolved'}
                      </button>
                    )}
                    {c.resolution_date && (
                      <div style={{ marginTop:6, fontSize:12, color:'var(--success)', fontWeight:600 }}>
                        ✅ Resolved on {c.resolution_date?.slice(0,10)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
