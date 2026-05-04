// src/pages/ComplaintsPage.jsx
import { useEffect, useState } from 'react'
import { MessageSquareWarning, Search, UserCheck } from 'lucide-react'
import api from '../api/client'

const STATUS_ORDER = ['Pending','Assigned','In Progress','Resolved','Closed']
const BADGE_MAP = {
  'Pending':     'badge-pending',
  'Assigned':    'badge-assigned',
  'In Progress': 'badge-progress',
  'Resolved':    'badge-resolved',
  'Closed':      'badge-closed',
}

function AssignModal({ complaint, staff, onClose, onDone }) {
  const [staffId, setStaffId] = useState('')
  const [saving, setSaving]   = useState(false)
  const avail = staff.filter(s => s.is_available || s.role.toLowerCase().includes(complaint.complaint_type?.toLowerCase().slice(0,4)))

  const submit = async () => {
    if (!staffId) return
    setSaving(true)
    try {
      await api.put(`/complaints/${complaint.complaint_id}/assign`, { staff_id: parseInt(staffId) })
      onDone()
      onClose()
    } catch (e) { alert(e.response?.data?.message || 'Assignment failed.') }
    finally { setSaving(false) }
  }

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:200, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div className="card" style={{ width:420, padding:28 }}>
        <h3 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:18, marginBottom:6 }}>Assign Staff</h3>
        <div style={{ fontSize:13, color:'var(--text-muted)', marginBottom:20 }}>
          Complaint #{complaint.complaint_id} · {complaint.complaint_type} · {complaint.room_number}
        </div>
        <select value={staffId} onChange={e => setStaffId(e.target.value)} style={{ marginBottom:16 }}>
          <option value="">Select available staff…</option>
          {staff.filter(s => s.is_available).map(s => (
            <option key={s.staff_id} value={s.staff_id}>{s.full_name} ({s.role})</option>
          ))}
        </select>
        <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving || !staffId}>{saving ? 'Assigning…' : 'Assign'}</button>
        </div>
      </div>
    </div>
  )
}

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState([])
  const [staff, setStaff]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [search, setSearch]         = useState('')
  const [statusF, setStatusF]       = useState('')
  const [typeF, setTypeF]           = useState('')
  const [assignTarget, setAssignTarget] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)

  const load = () => {
    setLoading(true)
    const params = {}
    if (statusF) params.status = statusF
    if (typeF)   params.type   = typeF
    Promise.all([
      api.get('/complaints', { params }),
      api.get('/staff', { params: { available: 'true' } }),
    ]).then(([c, s]) => {
      setComplaints(c.data.data)
      setStaff(s.data.data)
    }).finally(() => setLoading(false))
  }

  useEffect(load, [statusF, typeF])

  const updateStatus = async (id, status) => {
    setUpdatingId(id)
    try { await api.put(`/complaints/${id}/status`, { comp_status: status }); load() }
    catch (e) { alert(e.response?.data?.message || 'Update failed.') }
    finally { setUpdatingId(null) }
  }

  const filtered = complaints.filter(c =>
    !search ||
    c.student_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.description?.toLowerCase().includes(search.toLowerCase()) ||
    c.room_number?.includes(search)
  )

  const pendingCount = complaints.filter(c => c.comp_status === 'Pending').length

  return (
    <div className="fade-in">
      {assignTarget && (
        <AssignModal complaint={assignTarget} staff={staff}
          onClose={() => setAssignTarget(null)} onDone={load} />
      )}

      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 }}>
        <div>
          <h1 style={{ fontFamily:'var(--font-display)', fontSize:30, fontWeight:800 }}>Complaints</h1>
          <p style={{ color:'var(--text-muted)', fontSize:14, marginTop:4 }}>
            {complaints.length} total ·
            <span style={{ color:'var(--danger)', fontWeight:600 }}> {pendingCount} pending</span>
          </p>
        </div>
      </div>

      {/* Status pipeline */}
      <div style={{ display:'flex', gap:12, marginBottom:24 }}>
        {STATUS_ORDER.map(s => {
          const count = complaints.filter(c => c.comp_status === s).length
          return (
            <div key={s} className="card" style={{ flex:1, padding:'14px 16px', cursor:'pointer', border: statusF===s?'2px solid var(--accent)':'', transition:'all .15s' }}
              onClick={() => setStatusF(statusF === s ? '' : s)}>
              <div style={{ fontSize:22, fontFamily:'var(--font-display)', fontWeight:800 }}>{count}</div>
              <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>{s}</div>
            </div>
          )
        })}
      </div>

      {/* Filters */}
      <div className="card" style={{ padding:'14px 18px', marginBottom:18, display:'flex', gap:12, flexWrap:'wrap' }}>
        <div style={{ position:'relative', flex:1, minWidth:200 }}>
          <Search size={14} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'var(--text-muted)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search student, room, description…" style={{ paddingLeft:32 }} />
        </div>
        <select value={typeF} onChange={e => setTypeF(e.target.value)} style={{ width:160 }}>
          <option value="">All Types</option>
          {['Electrical','Plumbing','Carpentry','Cleanliness','Network','Other'].map(t => <option key={t}>{t}</option>)}
        </select>
        {(statusF || typeF) && (
          <button className="btn btn-ghost" onClick={() => { setStatusF(''); setTypeF('') }} style={{ fontSize:13 }}>Clear filters</button>
        )}
      </div>

      {/* Table */}
      <div className="card" style={{ overflow:'hidden' }}>
        {loading ? <div style={{ padding:50, textAlign:'center', color:'var(--text-muted)' }}>Loading…</div> : (
          <div style={{ overflowX:'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Student</th><th>Location</th><th>Type</th>
                  <th>Description</th><th>Reported</th><th>Status</th>
                  <th>Assigned To</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.complaint_id}>
                    <td style={{ color:'var(--text-muted)', fontSize:12.5 }}>{c.complaint_id}</td>
                    <td style={{ fontWeight:600, fontSize:13.5 }}>{c.student_name}</td>
                    <td style={{ fontSize:13 }}>
                      <div>{c.hostel_name}</div>
                      <div style={{ color:'var(--text-muted)', fontSize:12 }}>Room {c.room_number}</div>
                    </td>
                    <td><span className="badge badge-assigned">{c.complaint_type}</span></td>
                    <td style={{ fontSize:13, maxWidth:200 }}>
                      <div style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                        {c.description}
                      </div>
                    </td>
                    <td style={{ fontSize:12, color:'var(--text-muted)' }}>
                      {c.date_reported?.slice(0,10)}
                    </td>
                    <td>
                      <select value={c.comp_status}
                        disabled={updatingId === c.complaint_id}
                        onChange={e => updateStatus(c.complaint_id, e.target.value)}
                        style={{ fontSize:12.5, padding:'5px 8px', width:130,
                          color: c.comp_status==='Pending'?'#E65100':c.comp_status==='Resolved'?'#2E7D32':'var(--text-primary)',
                          fontWeight:600, border:'1.5px solid var(--border)' }}>
                        {STATUS_ORDER.map(s => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td style={{ fontSize:13 }}>
                      {c.assigned_to
                        ? <span style={{ color:'var(--text-secondary)' }}>{c.assigned_to}</span>
                        : <span style={{ color:'var(--text-muted)' }}>—</span>}
                    </td>
                    <td>
                      {c.comp_status === 'Pending' && (
                        <button className="btn btn-ghost" style={{ padding:'6px 12px', fontSize:12.5 }}
                          onClick={() => setAssignTarget(c)}>
                          <UserCheck size={14}/> Assign
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={9} style={{ textAlign:'center', color:'var(--text-muted)', padding:40 }}>No complaints found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
