import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, UserPlus, X } from 'lucide-react'
import api from '../api/client'

function AddModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    student_id:'', full_name:'', father_name:'', mother_name:'', gender:'M',
    dept_code:'CSE', study_year:'2', cgpa:'', contact_no:'', email:'', dob:'', address:''
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const DEPTS = ['CSE','ECE','ME','CE','CHE','EE','BIO','MCA']

  const submit = async (e) => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      await api.post('/students', { ...form, study_year: parseInt(form.study_year), cgpa: parseFloat(form.cgpa) })
      onSaved()
    } catch (err) { setError(err.response?.data?.message || 'Failed to add student.') }
    finally { setSaving(false) }
  }

  const inp = { width:'100%', padding:'9px 12px', border:'1.5px solid #E4E8EF', borderRadius:6, fontSize:14, fontFamily:'inherit', outline:'none', background:'#fff', color:'#0D1B2A', boxSizing:'border-box' }
  const lbl = { fontSize:12, color:'#9CA8B8', display:'block', marginBottom:5 }

  return createPortal(
    <div style={{ position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.55)', zIndex:99999, display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}>
      <div style={{ background:'#fff', borderRadius:16, padding:32, width:'100%', maxWidth:620, maxHeight:'90vh', overflowY:'auto', boxShadow:'0 20px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24 }}>
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:22, fontWeight:700, margin:0 }}>Add New Student</h2>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'#9CA8B8', fontSize:20, lineHeight:1 }}><X size={20}/></button>
        </div>
        <form onSubmit={submit} style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
          {[['Student ID','student_id','text'],['Full Name','full_name','text'],["Father's Name",'father_name','text'],["Mother's Name",'mother_name','text'],['Contact No.','contact_no','text'],['Email','email','email'],['Date of Birth','dob','date'],['CGPA','cgpa','number']].map(([label,field,type]) => (
            <div key={field}>
              <label style={lbl}>{label}</label>
              <input type={type} value={form[field]} onChange={e => set(field, e.target.value)} style={inp} required step={field==='cgpa'?'0.01':undefined} />
            </div>
          ))}
          <div><label style={lbl}>Gender</label>
            <select value={form.gender} onChange={e => set('gender', e.target.value)} style={inp}>
              <option value="M">Male</option><option value="F">Female</option>
            </select>
          </div>
          <div><label style={lbl}>Department</label>
            <select value={form.dept_code} onChange={e => set('dept_code', e.target.value)} style={inp}>
              {DEPTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div><label style={lbl}>Study Year</label>
            <select value={form.study_year} onChange={e => set('study_year', e.target.value)} style={inp}>
              {['1','2','3','4','5'].map(y => <option key={y}>{y}</option>)}
            </select>
          </div>
          <div style={{ gridColumn:'1/-1' }}><label style={lbl}>Address</label>
            <textarea value={form.address} onChange={e => set('address', e.target.value)} rows={2} style={{ ...inp, resize:'vertical' }} />
          </div>
          {error && <div style={{ gridColumn:'1/-1', background:'#FFEBEE', color:'#E05C6A', padding:'10px 14px', borderRadius:6, fontSize:13 }}>{error}</div>}
          <div style={{ gridColumn:'1/-1', display:'flex', gap:10, justifyContent:'flex-end', marginTop:8 }}>
            <button type="button" onClick={onClose} style={{ padding:'9px 18px', borderRadius:6, border:'1.5px solid #E4E8EF', background:'transparent', cursor:'pointer', fontSize:14 }}>Cancel</button>
            <button type="submit" disabled={saving} style={{ padding:'9px 18px', borderRadius:6, border:'none', background:'#E8641A', color:'#fff', cursor:'pointer', fontSize:14, fontWeight:600 }}>{saving?'Saving…':'Add Student'}</button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

export default function StudentsPage() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [genderF, setGenderF] = useState('')
  const [deptF, setDeptF] = useState('')
  const [unalloc, setUnalloc] = useState(false)
  const [showAdd, setShowAdd] = useState(false)

  const load = () => {
    setLoading(true)
    const params = {}
    if (genderF) params.gender = genderF
    if (deptF) params.dept = deptF
    if (unalloc) params.unallocated = 'true'
    api.get('/students', { params }).then(r => setStudents(r.data.data)).finally(() => setLoading(false))
  }

  useEffect(load, [genderF, deptF, unalloc])

  const filtered = students.filter(s =>
    !search || s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.student_id?.includes(search) || s.email?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="fade-in">
      {showAdd && <AddModal onClose={() => setShowAdd(false)} onSaved={() => { setShowAdd(false); load() }} />}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 }}>
        <div>
          <h1 style={{ fontFamily:'var(--font-display)', fontSize:30, fontWeight:800 }}>Students</h1>
          <p style={{ color:'var(--text-muted)', fontSize:14, marginTop:4 }}>{students.length} students registered</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}><UserPlus size={16}/> Add Student</button>
      </div>
      <div className="card" style={{ padding:'16px 20px', marginBottom:18, display:'flex', gap:12, alignItems:'center', flexWrap:'wrap' }}>
        <div style={{ position:'relative', flex:1, minWidth:220 }}>
          <Search size={15} style={{ position:'absolute', left:11, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} />
          <input placeholder="Search name, ID, email…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft:34 }} />
        </div>
        <select value={genderF} onChange={e => setGenderF(e.target.value)} style={{ width:130 }}>
          <option value="">All Genders</option><option value="M">Male</option><option value="F">Female</option>
        </select>
        <select value={deptF} onChange={e => setDeptF(e.target.value)} style={{ width:130 }}>
          <option value="">All Depts</option>
          {['CSE','ECE','ME','CE','CHE','EE','BIO','MCA'].map(d => <option key={d}>{d}</option>)}
        </select>
        <label style={{ display:'flex', alignItems:'center', gap:7, fontSize:13.5, cursor:'pointer', whiteSpace:'nowrap' }}>
          <input type="checkbox" checked={unalloc} onChange={e => setUnalloc(e.target.checked)} style={{ width:'auto', accentColor:'var(--accent)' }} />
          Unallocated only
        </label>
        <span style={{ fontSize:13, color:'var(--text-muted)' }}>{filtered.length} shown</span>
      </div>
      <div className="card" style={{ overflow:'hidden' }}>
        {loading ? <div style={{ padding:40, textAlign:'center', color:'var(--text-muted)' }}>Loading students…</div> : (
          <div style={{ overflowX:'auto' }}>
            <table>
              <thead><tr><th>Student ID</th><th>Name</th><th>Mother's Name</th><th>Dept</th><th>Year</th><th>CGPA</th><th>Room</th><th>Status</th></tr></thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s.student_id}>
                    <td style={{ fontFamily:'monospace', fontSize:12.5, color:'var(--text-secondary)' }}>{s.student_id}</td>
                    <td><div style={{ fontWeight:600 }}>{s.full_name}</div><div style={{ fontSize:12, color:'var(--text-muted)' }}>{s.email}</div></td>
                    <td style={{ fontSize:13 }}>{s.mother_name}</td>
                    <td><span className="badge badge-assigned">{s.dept_name?.split(' ')[0]||'—'}</span></td>
                    <td style={{ textAlign:'center' }}>{s.study_year}</td>
                    <td><span style={{ fontWeight:700, color:s.cgpa>=8.5?'var(--success)':s.cgpa>=7?'var(--accent)':'var(--danger)' }}>{s.cgpa}</span></td>
                    <td style={{ fontSize:13 }}>{s.hostel_name?<span>{s.hostel_name} / <b>{s.room_number}</b></span>:<span style={{ color:'var(--text-muted)' }}>—</span>}</td>
                    <td>{s.is_allocated?<span className="badge badge-active">Allocated</span>:<span className="badge badge-pending">Unallocated</span>}</td>
                  </tr>
                ))}
                {filtered.length===0&&<tr><td colSpan={8} style={{ textAlign:'center', color:'var(--text-muted)', padding:40 }}>No students found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
