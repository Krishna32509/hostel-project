import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { Building2, LogOut, CheckCircle, Clock, Wrench, AlertCircle } from 'lucide-react'
import api from '../api/client'

const STATUS_MAP = {
  'Pending':     { cls:'badge-pending',  label:'Pending' },
  'Assigned':    { cls:'badge-assigned', label:'Assigned to You' },
  'In Progress': { cls:'badge-progress', label:'In Progress' },
  'Resolved':    { cls:'badge-resolved', label:'Resolved' },
  'Closed':      { cls:'badge-closed',   label:'Closed' },
}

const TYPE_COLOR = {
  Electrical:'#5B9CF6', Plumbing:'#2EC4A9', Carpentry:'#F5B740',
  Cleanliness:'#9C88D0', Network:'#E8641A', Other:'#9CA8B8'
}

export default function StaffPortal() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)

  const load = () => {
    setLoading(true)
    api.get(`/staff/${user.staff_id}/complaints`)
      .then(r => setComplaints(r.data.data))
      .finally(() => setLoading(false))
  }

  useEffect(load, [user.staff_id])

  const markInProgress = async (complaintId) => {
    setUpdating(complaintId)
    try {
      await api.put(`/staff/${user.staff_id}/complaints/${complaintId}/status`, { comp_status: 'In Progress' })
      load()
    } catch(e) { alert(e.response?.data?.message || 'Update failed.') }
    finally { setUpdating(null) }
  }

  const handleLogout = () => { logout(); navigate('/login') }
  const active   = complaints.filter(c => !['Resolved','Closed'].includes(c.comp_status))
  const resolved = complaints.filter(c => ['Resolved','Closed'].includes(c.comp_status))

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)' }}>
      <nav style={{ background:'var(--navy)', borderBottom:'1px solid var(--navy-border)', padding:'0 36px', display:'flex', alignItems:'center', justifyContent:'space-between', height:64 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div style={{ width:34, height:34, background:'var(--accent)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Building2 size={18} color="#fff" />
          </div>
          <div>
            <div style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:14, color:'#fff' }}>HMS Staff Portal</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)' }}>Thapar Institute</div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:13.5, fontWeight:600, color:'#fff' }}>{user.name}</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)', textTransform:'capitalize' }}>{user.staff_role} · ID: {user.staff_id}</div>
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
          <p style={{ color:'var(--text-muted)', fontSize:14, marginTop:4 }}>
            Your assigned complaints · <span style={{ color:'var(--danger)', fontWeight:600 }}>{active.length} active</span> · {resolved.length} resolved
          </p>
          <div style={{ marginTop:10, padding:'10px 14px', background:'#E3F2FD', borderRadius:8, fontSize:13, color:'#1565C0' }}>
            💡 Mark complaint as <b>In Progress</b> when you start working. The student will then confirm resolution from their portal.
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:28 }}>
          {[
            { label:'Total Assigned', value:complaints.length,                                           color:'var(--info)',    icon:Wrench },
            { label:'In Progress',    value:complaints.filter(c=>c.comp_status==='In Progress').length,  color:'var(--warning)', icon:Clock },
            { label:'Resolved',       value:resolved.length,                                             color:'var(--success)', icon:CheckCircle },
            { label:'Awaiting Start', value:complaints.filter(c=>c.comp_status==='Assigned').length,     color:'var(--danger)',  icon:AlertCircle },
          ].map(({ label, value, color, icon:Icon }) => (
            <div key={label} className="card" style={{ padding:'16px 18px', display:'flex', alignItems:'center', gap:12 }}>
              <div style={{ width:38, height:38, borderRadius:10, background:color+'18', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <Icon size={18} color={color} />
              </div>
              <div>
                <div style={{ fontSize:22, fontFamily:'var(--font-display)', fontWeight:800 }}>{value}</div>
                <div style={{ fontSize:12, color:'var(--text-muted)' }}>{label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="card" style={{ marginBottom:20, overflow:'hidden' }}>
          <div style={{ padding:'16px 22px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)' }}>
            <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:17, margin:0 }}>Active Complaints</h2>
          </div>
          {loading ? (
            <div style={{ padding:40, textAlign:'center', color:'var(--text-muted)' }}>Loading…</div>
          ) : active.length === 0 ? (
            <div style={{ padding:40, textAlign:'center', color:'var(--text-muted)' }}>
              <div style={{ fontSize:32, marginBottom:8 }}>✅</div>
              <div style={{ fontWeight:600 }}>All caught up!</div>
              <div style={{ fontSize:13, marginTop:4 }}>No active complaints assigned to you.</div>
            </div>
          ) : (
            <div style={{ padding:16, display:'flex', flexDirection:'column', gap:12 }}>
              {active.map(c => (
                <div key={c.complaint_id} style={{ border:'1.5px solid var(--border)', borderRadius:12, padding:18, borderLeft:`4px solid ${TYPE_COLOR[c.complaint_type]||'#ccc'}` }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
                    <div>
                      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                        <span style={{ fontWeight:700, fontSize:15 }}>{c.complaint_type} Issue</span>
                        <span className={`badge ${STATUS_MAP[c.comp_status]?.cls}`}>{STATUS_MAP[c.comp_status]?.label}</span>
                      </div>
                      <div style={{ fontSize:13, color:'var(--text-secondary)' }}>{c.description}</div>
                    </div>
                    <div style={{ fontSize:12, color:'var(--text-muted)', textAlign:'right', whiteSpace:'nowrap', marginLeft:12 }}>
                      #{c.complaint_id}<br/>{c.date_reported?.slice(0,10)}
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:16, fontSize:13, color:'var(--text-secondary)', marginBottom:14, flexWrap:'wrap' }}>
                    <span>🏠 <b>{c.hostel_name}</b></span>
                    <span>🚪 Room <b>{c.room_number}</b></span>
                    <span>📶 Floor <b>{c.floor_no}</b></span>
                    <span>👤 <b>{c.student_name}</b></span>
                    <span>⏱ {Math.round(c.hours_elapsed||0)}h elapsed</span>
                  </div>
                  {/* Staff can ONLY mark In Progress — student marks Resolved */}
                  {c.comp_status === 'Assigned' && (
                    <button onClick={() => markInProgress(c.complaint_id)}
                      disabled={updating===c.complaint_id}
                      style={{ padding:'8px 16px', borderRadius:6, border:'none', background:'#F5B740', color:'#fff', cursor:'pointer', fontSize:13, fontWeight:600 }}>
                      {updating===c.complaint_id ? '…' : '🔧 Mark In Progress'}
                    </button>
                  )}
                  {c.comp_status === 'In Progress' && (
                    <div style={{ padding:'10px 14px', background:'#E3F2FD', borderRadius:8, fontSize:13, color:'#1565C0' }}>
                      ⏳ Waiting for student to confirm resolution from their portal.
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {resolved.length > 0 && (
          <div className="card" style={{ overflow:'hidden' }}>
            <div style={{ padding:'16px 22px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)' }}>
              <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:17, margin:0 }}>Resolved History</h2>
            </div>
            <table>
              <thead><tr><th>#</th><th>Type</th><th>Location</th><th>Student</th><th>Resolved On</th></tr></thead>
              <tbody>
                {resolved.map(c => (
                  <tr key={c.complaint_id}>
                    <td style={{ color:'var(--text-muted)', fontSize:12.5 }}>{c.complaint_id}</td>
                    <td><span className="badge badge-assigned">{c.complaint_type}</span></td>
                    <td style={{ fontSize:13 }}>{c.hostel_name} / Room {c.room_number}</td>
                    <td style={{ fontSize:13 }}>{c.student_name}</td>
                    <td style={{ fontSize:12.5, color:'var(--text-muted)' }}>{c.resolution_date?.slice(0,10)||'—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
