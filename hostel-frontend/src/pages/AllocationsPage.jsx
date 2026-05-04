import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Play, ArrowRightLeft, LogOut, Search } from 'lucide-react'
import api from '../api/client'

function TransferModal({ onClose, onDone }) {
  const [studentId, setStudentId] = useState('')
  const [roomId, setRoomId] = useState('')
  const [rooms, setRooms] = useState([])
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    api.get('/rooms', { params: { status: 'Available' } }).then(r => setRooms(r.data.data))
  }, [])

  const submit = async () => {
    if (!studentId || !roomId) return
    setSaving(true); setMsg('')
    try {
      await api.put('/allocations/transfer', { student_id: studentId, new_room_id: parseInt(roomId) })
      setMsg('✅ Transfer successful!')
      setTimeout(() => { onDone(); onClose() }, 1000)
    } catch (e) { setMsg('❌ ' + (e.response?.data?.message || 'Transfer failed.')) }
    finally { setSaving(false) }
  }

  const inp = { width:'100%', padding:'9px 12px', border:'1.5px solid #E4E8EF', borderRadius:6, fontSize:14, fontFamily:'inherit', outline:'none', background:'#fff', color:'#0D1B2A', boxSizing:'border-box' }

  return createPortal(
    <div style={{ position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.55)', zIndex:99999, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ background:'#fff', borderRadius:16, padding:30, width:440, boxShadow:'0 20px 60px rgba(0,0,0,0.3)' }}>
        <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:20, marginBottom:22, margin:0, marginBottom:22 }}>Transfer Student</h2>
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div>
            <label style={{ fontSize:12, color:'#9CA8B8', display:'block', marginBottom:5 }}>STUDENT ID</label>
            <input value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="e.g. 1024031113" style={inp} />
          </div>
          <div>
            <label style={{ fontSize:12, color:'#9CA8B8', display:'block', marginBottom:5 }}>NEW ROOM</label>
            <select value={roomId} onChange={e => setRoomId(e.target.value)} style={inp}>
              <option value="">Select available room…</option>
              {rooms.map(r => <option key={r.room_id} value={r.room_id}>{r.hostel_name} / {r.room_number} ({r.free_beds} free)</option>)}
            </select>
          </div>
          {msg && <div style={{ padding:'10px 14px', borderRadius:6, fontSize:13, background:msg.startsWith('✅')?'#E8F5E9':'#FFEBEE', color:msg.startsWith('✅')?'#2E7D32':'#E05C6A' }}>{msg}</div>}
          <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:4 }}>
            <button onClick={onClose} style={{ padding:'9px 18px', borderRadius:6, border:'1.5px solid #E4E8EF', background:'transparent', cursor:'pointer', fontSize:14 }}>Cancel</button>
            <button onClick={submit} disabled={saving || !studentId || !roomId}
              style={{ padding:'9px 18px', borderRadius:6, border:'none', background:'#E8641A', color:'#fff', cursor:'pointer', fontSize:14, fontWeight:600 }}>
              {saving ? 'Transferring…' : 'Transfer'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default function AllocationsPage() {
  const [allocs, setAllocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showTransfer, setShowTransfer] = useState(false)
  const [bulkGender, setBulkGender] = useState('M')
  const [bulkRunning, setBulkRunning] = useState(false)
  const [bulkMsg, setBulkMsg] = useState('')
  const [vacateId, setVacateId] = useState('')
  const [vacating, setVacating] = useState(false)

  const load = () => {
    setLoading(true)
    api.get('/allocations').then(r => setAllocs(r.data.data)).finally(() => setLoading(false))
  }

  useEffect(load, [])

  const runBulk = async () => {
    setBulkRunning(true); setBulkMsg('')
    try {
      const r = await api.post('/allocations/bulk', { gender: bulkGender })
      setBulkMsg(`✅ ${r.data.message}`)
      load()
    } catch (e) { setBulkMsg('❌ ' + (e.response?.data?.message || 'Failed.')) }
    finally { setBulkRunning(false) }
  }

  const runVacate = async () => {
    if (!vacateId) return
    setVacating(true)
    try { await api.put('/allocations/vacate', { student_id: vacateId }); setVacateId(''); load() }
    catch (e) { alert(e.response?.data?.message || 'Vacate failed.') }
    finally { setVacating(false) }
  }

  const filtered = allocs.filter(a =>
    !search || a.student_name?.toLowerCase().includes(search.toLowerCase()) ||
    a.student_id?.includes(search) || a.hostel_name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="fade-in">
      {showTransfer && <TransferModal onClose={() => setShowTransfer(false)} onDone={load} />}
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontFamily:'var(--font-display)', fontSize:30, fontWeight:800 }}>Allocations</h1>
        <p style={{ color:'var(--text-muted)', fontSize:14, marginTop:4 }}>{allocs.length} active allocations</p>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16, marginBottom:24 }}>
        <div className="card" style={{ padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
            <Play size={16} color="var(--accent)" />
            <span style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:14 }}>Bulk Allocate</span>
          </div>
          <p style={{ fontSize:12.5, color:'var(--text-muted)', marginBottom:14 }}>Run automated allocation using mother's name + CGPA priority.</p>
          <div style={{ display:'flex', gap:8 }}>
            <select value={bulkGender} onChange={e => setBulkGender(e.target.value)} style={{ flex:1 }}>
              <option value="M">Male</option><option value="F">Female</option>
            </select>
            <button className="btn btn-primary" onClick={runBulk} disabled={bulkRunning} style={{ whiteSpace:'nowrap' }}>
              {bulkRunning ? 'Running…' : 'Run'}
            </button>
          </div>
          {bulkMsg && <div style={{ marginTop:10, fontSize:12.5, color:bulkMsg.startsWith('✅')?'var(--success)':'var(--danger)' }}>{bulkMsg}</div>}
        </div>
        <div className="card" style={{ padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
            <ArrowRightLeft size={16} color="var(--info)" />
            <span style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:14 }}>Transfer Student</span>
          </div>
          <p style={{ fontSize:12.5, color:'var(--text-muted)', marginBottom:14 }}>Move a student from their current room to a different available room.</p>
          <button className="btn btn-ghost" style={{ width:'100%', justifyContent:'center' }} onClick={() => setShowTransfer(true)}>
            <ArrowRightLeft size={15}/> Open Transfer
          </button>
        </div>
        <div className="card" style={{ padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
            <LogOut size={16} color="var(--danger)" />
            <span style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:14 }}>Vacate Student</span>
          </div>
          <p style={{ fontSize:12.5, color:'var(--text-muted)', marginBottom:14 }}>Check out a student and free their room.</p>
          <div style={{ display:'flex', gap:8 }}>
            <input value={vacateId} onChange={e => setVacateId(e.target.value)} placeholder="Student ID" style={{ flex:1 }} />
            <button className="btn btn-danger" onClick={runVacate} disabled={vacating || !vacateId} style={{ whiteSpace:'nowrap' }}>
              {vacating ? '…' : 'Vacate'}
            </button>
          </div>
        </div>
      </div>
      <div className="card" style={{ overflow:'hidden' }}>
        <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--border)', display:'flex', gap:12 }}>
          <div style={{ position:'relative', flex:1, maxWidth:320 }}>
            <Search size={14} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search student or hostel…" style={{ paddingLeft:32 }} />
          </div>
          <span style={{ display:'flex', alignItems:'center', fontSize:13, color:'var(--text-muted)' }}>{filtered.length} shown</span>
        </div>
        {loading ? <div style={{ padding:50, textAlign:'center', color:'var(--text-muted)' }}>Loading…</div> : (
          <div style={{ overflowX:'auto' }}>
            <table>
              <thead><tr><th>Student ID</th><th>Name</th><th>Gender</th><th>Dept</th><th>CGPA</th><th>Hostel</th><th>Room</th><th>Floor</th><th>Since</th></tr></thead>
              <tbody>
                {filtered.map(a => (
                  <tr key={a.allocation_id}>
                    <td style={{ fontFamily:'monospace', fontSize:12.5, color:'var(--text-secondary)' }}>{a.student_id}</td>
                    <td style={{ fontWeight:600 }}>{a.student_name}</td>
                    <td><span className={`badge ${a.gender==='M'?'badge-active':'badge-assigned'}`}>{a.gender==='M'?'Male':'Female'}</span></td>
                    <td style={{ fontSize:13 }}>{a.dept_name?.split(' ')[0]}</td>
                    <td style={{ fontWeight:700, color:a.cgpa>=8.5?'var(--success)':'var(--accent)' }}>{a.cgpa}</td>
                    <td>{a.hostel_name}</td>
                    <td><b>{a.room_number}</b></td>
                    <td>{a.floor_no}</td>
                    <td style={{ fontSize:12.5, color:'var(--text-muted)' }}>{a.allocation_date?.slice(0,10)}</td>
                  </tr>
                ))}
                {filtered.length===0&&<tr><td colSpan={9} style={{ textAlign:'center', color:'var(--text-muted)', padding:40 }}>No allocations found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
