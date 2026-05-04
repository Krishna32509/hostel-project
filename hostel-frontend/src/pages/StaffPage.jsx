import { useEffect, useState } from 'react'
import { UserCog, ToggleLeft, ToggleRight } from 'lucide-react'
import api from '../api/client'

const ROLE_COLOR = {
  Electrician:'#5B9CF6', Plumber:'#2EC4A9', Carpenter:'#F5B740',
  Cleaner:'#9C88D0', Network:'#E8641A', Warden:'#E05C6A', Other:'#9CA8B8'
}

export default function StaffPage() {
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [roleF, setRoleF] = useState('')
  const [toggling, setToggling] = useState(null)

  const load = () => {
    setLoading(true)
    const params = {}
    if (roleF) params.role = roleF
    api.get('/staff', { params }).then(r => setStaff(r.data.data)).finally(() => setLoading(false))
  }

  useEffect(load, [roleF])

  const toggle = async (s) => {
    setToggling(s.staff_id)
    try {
      await api.put(`/staff/${s.staff_id}/availability`, { is_available: !s.is_available })
      load()
    } finally { setToggling(null) }
  }

  const roles = ['Warden','Electrician','Plumber','Carpenter','Cleaner','Network','Other']

  return (
    <div className="fade-in">
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontFamily:'var(--font-display)', fontSize:30, fontWeight:800 }}>Staff</h1>
        <p style={{ color:'var(--text-muted)', fontSize:14, marginTop:4 }}>
          {staff.filter(s=>s.is_available).length} available · {staff.filter(s=>!s.is_available).length} busy
        </p>
      </div>
      <div className="card" style={{ padding:'14px 18px', marginBottom:18, display:'flex', gap:12 }}>
        <select value={roleF} onChange={e => setRoleF(e.target.value)} style={{ width:180 }}>
          <option value="">All Roles</option>
          {roles.map(r => <option key={r}>{r}</option>)}
        </select>
      </div>
      {loading ? <div style={{ padding:60, textAlign:'center', color:'var(--text-muted)' }}>Loading…</div> : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16 }}>
          {staff.map(s => (
            <div key={s.staff_id} className="card" style={{ padding:20, opacity:s.is_available?1:0.75 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
                <div style={{ width:44, height:44, borderRadius:12, background:(ROLE_COLOR[s.role]||'#ccc')+'20', display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <UserCog size={22} color={ROLE_COLOR[s.role]||'#888'} />
                </div>
                <span className={`badge ${s.is_available?'badge-active':'badge-closed'}`}>
                  {s.is_available?'Available':'Busy'}
                </span>
              </div>
              <div style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:16, marginBottom:4 }}>{s.full_name}</div>
              <div style={{ display:'flex', gap:8, marginBottom:10, flexWrap:'wrap' }}>
                <span className="badge" style={{ background:(ROLE_COLOR[s.role]||'#ccc')+'20', color:ROLE_COLOR[s.role]||'#888' }}>{s.role}</span>
                {s.hostel_name && <span className="badge badge-assigned">{s.hostel_name}</span>}
              </div>
              <div style={{ fontSize:12.5, color:'var(--text-muted)', marginBottom:14 }}>{s.contact_no}</div>
              {s.active_complaints > 0 && (
                <div style={{ fontSize:12.5, color:'var(--warning)', fontWeight:600, marginBottom:12 }}>
                  ⚠ {s.active_complaints} active complaint{s.active_complaints>1?'s':''}
                </div>
              )}
              <button onClick={() => toggle(s)} disabled={toggling===s.staff_id}
                className="btn btn-ghost" style={{ width:'100%', justifyContent:'center', fontSize:13 }}>
                {s.is_available
                  ? <><ToggleRight size={16} color="var(--success)"/> Mark Busy</>
                  : <><ToggleLeft size={16}/> Mark Available</>}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
