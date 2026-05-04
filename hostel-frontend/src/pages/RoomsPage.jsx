import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { BedDouble, Wrench, CheckCircle } from 'lucide-react'
import api from '../api/client'

const STATUS_COLOR = {
  Available:          { bg:'#E8F5E9', color:'#2E7D32', dot:'#2EC4A9' },
  Full:               { bg:'#FFEBEE', color:'#C62828', dot:'#E05C6A' },
  'Under Maintenance':{ bg:'#FFF3E0', color:'#E65100', dot:'#F5B740' },
}

function RoomCard({ room, onClick }) {
  const s = STATUS_COLOR[room.room_status] || STATUS_COLOR.Available
  return (
    <div onClick={() => onClick(room)} style={{
      background:s.bg, border:`1.5px solid ${s.dot}40`, borderRadius:10,
      padding:'12px 14px', cursor:'pointer', transition:'all .15s',
    }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:6 }}>
        <span style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:15 }}>{room.room_number}</span>
        <span style={{ width:8, height:8, borderRadius:'50%', background:s.dot, display:'block', marginTop:3 }} />
      </div>
      <div style={{ fontSize:12, color:'var(--text-secondary)' }}>Floor {room.floor_no}</div>
      <div style={{ display:'flex', alignItems:'center', gap:5, marginTop:8 }}>
        <BedDouble size={13} color={s.color} />
        <span style={{ fontSize:12.5, fontWeight:600, color:s.color }}>{room.occupancy}/{room.capacity}</span>
      </div>
    </div>
  )
}

function OccupantsModal({ room, onClose }) {
  const [occupants, setOccupants] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const isMaintenance = room.room_status === 'Under Maintenance'

  useEffect(() => {
    api.get(`/rooms/${room.room_id}/occupants`)
      .then(r => setOccupants(r.data.data))
      .finally(() => setLoading(false))
  }, [room.room_id])

  const toggleMaintenance = async () => {
    setSaving(true); setMsg('')
    const newStatus = isMaintenance ? 'Available' : 'Under Maintenance'
    try {
      await api.put(`/rooms/${room.room_id}/status`, { room_status: newStatus })
      if (!isMaintenance && occupants.length > 0) {
        setMsg(`✅ Room marked Under Maintenance. ${occupants.length} student(s) auto-relocated to available rooms.`)
      } else {
        setMsg(`✅ Room marked as ${newStatus}.`)
      }
      onClose(true)
    } catch(e) {
      setMsg('❌ ' + (e.response?.data?.message || 'Update failed.'))
    } finally { setSaving(false) }
  }

  return createPortal(
    <div style={{ position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.55)', zIndex:99999, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ background:'#fff', borderRadius:16, padding:28, width:500, maxHeight:'90vh', overflowY:'auto', boxShadow:'0 20px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
          <div>
            <h2 style={{ fontFamily:'var(--font-display)', fontSize:20, fontWeight:700, margin:0 }}>{room.room_number}</h2>
            <div style={{ fontSize:13, color:'#9CA8B8', marginTop:2 }}>
              {room.hostel_name} · Floor {room.floor_no} · Capacity {room.capacity}
            </div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <span style={{
              padding:'4px 10px', borderRadius:20, fontSize:12, fontWeight:600,
              background: isMaintenance ? '#FFF3E0' : room.room_status==='Full' ? '#FFEBEE' : '#E8F5E9',
              color: isMaintenance ? '#E65100' : room.room_status==='Full' ? '#C62828' : '#2E7D32'
            }}>{room.room_status}</span>
            <button onClick={() => onClose(false)} style={{ background:'none', border:'none', cursor:'pointer', color:'#9CA8B8', fontSize:22 }}>✕</button>
          </div>
        </div>

        {/* Occupants */}
        <div style={{ marginBottom:20 }}>
          <div style={{ fontSize:12, color:'#9CA8B8', marginBottom:8, letterSpacing:'0.05em' }}>
            CURRENT OCCUPANTS ({occupants.length}/{room.capacity})
          </div>
          {loading ? <div style={{ color:'#9CA8B8', fontSize:13 }}>Loading…</div>
          : occupants.length === 0
            ? <div style={{ color:'#9CA8B8', fontSize:13, padding:'12px 0' }}>Room is currently empty.</div>
            : occupants.map(o => (
                <div key={o.student_id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom:'1px solid #E4E8EF' }}>
                  <div>
                    <div style={{ fontWeight:600, fontSize:14 }}>{o.full_name}</div>
                    <div style={{ fontSize:12, color:'#9CA8B8' }}>{o.student_id?.trim()} · {o.dept_name?.split(' ')[0]}</div>
                  </div>
                  <span style={{ fontWeight:700, fontSize:13, color:o.cgpa>=8.5?'#2EC4A9':'#E8641A' }}>CGPA {o.cgpa}</span>
                </div>
              ))
          }
        </div>

        {/* System info */}
        <div style={{ background:'#F4F6FA', borderRadius:8, padding:'12px 14px', marginBottom:18, fontSize:13, color:'#6B7A8D' }}>
          <div style={{ fontWeight:600, marginBottom:4 }}>ℹ️ Room Status Rules</div>
          <div>• <b>Available / Full</b> — managed automatically by the system based on occupancy</div>
          <div style={{ marginTop:4 }}>• <b>Under Maintenance</b> — set manually by admin. Occupants will be <b>auto-relocated</b> to available rooms.</div>
        </div>

        {/* Maintenance toggle */}
        {msg ? (
          <div style={{ padding:'12px 14px', borderRadius:8, fontSize:13, fontWeight:500,
            background: msg.startsWith('✅') ? '#E8F5E9' : '#FFEBEE',
            color: msg.startsWith('✅') ? '#2E7D32' : '#E05C6A' }}>
            {msg}
          </div>
        ) : (
          <div style={{ display:'flex', gap:10 }}>
            {isMaintenance ? (
              <button onClick={toggleMaintenance} disabled={saving}
                style={{ flex:1, padding:'11px', borderRadius:8, border:'none', background:'#2EC4A9', color:'#fff', cursor:'pointer', fontSize:14, fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                <CheckCircle size={16}/> {saving ? 'Updating…' : 'Mark as Available (Maintenance Done)'}
              </button>
            ) : (
              <button onClick={toggleMaintenance} disabled={saving}
                style={{ flex:1, padding:'11px', borderRadius:8, border:'none', background:'#F5B740', color:'#fff', cursor:'pointer', fontSize:14, fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                <Wrench size={16}/> {saving ? 'Updating…' : `Mark Under Maintenance${occupants.length > 0 ? ` (${occupants.length} student(s) will be relocated)` : ''}`}
              </button>
            )}
            <button onClick={() => onClose(false)}
              style={{ padding:'11px 18px', borderRadius:8, border:'1.5px solid #E4E8EF', background:'transparent', cursor:'pointer', fontSize:14 }}>
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState([])
  const [hostels, setHostels] = useState([])
  const [selHostel, setSelHostel] = useState('')
  const [selStatus, setSelStatus] = useState('')
  const [selRoom, setSelRoom] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    const params = {}
    if (selHostel) params.hostel_id = selHostel
    if (selStatus) params.status    = selStatus
    Promise.all([
      api.get('/rooms', { params }),
      api.get('/hostels'),
    ]).then(([r, h]) => {
      setRooms(r.data.data)
      setHostels(h.data.data)
    }).finally(() => setLoading(false))
  }

  useEffect(load, [selHostel, selStatus])

  const grouped = rooms.reduce((acc, r) => {
    const key = r.hostel_name
    if (!acc[key]) acc[key] = {}
    const floor = `Floor ${r.floor_no}`
    if (!acc[key][floor]) acc[key][floor] = []
    acc[key][floor].push(r)
    return acc
  }, {})

  const counts = {
    available: rooms.filter(r => r.room_status === 'Available').length,
    full:      rooms.filter(r => r.room_status === 'Full').length,
    maint:     rooms.filter(r => r.room_status === 'Under Maintenance').length,
  }

  return (
    <div className="fade-in">
      {selRoom && <OccupantsModal room={selRoom} onClose={(refresh) => { setSelRoom(null); if (refresh) load() }} />}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:28 }}>
        <div>
          <h1 style={{ fontFamily:'var(--font-display)', fontSize:30, fontWeight:800 }}>Rooms</h1>
          <p style={{ color:'var(--text-muted)', fontSize:14, marginTop:4 }}>
            <span style={{ color:'var(--success)', fontWeight:600 }}>{counts.available} available</span>
            &nbsp;·&nbsp;<span style={{ color:'var(--danger)', fontWeight:600 }}>{counts.full} full</span>
            &nbsp;·&nbsp;<span style={{ color:'var(--warning)', fontWeight:600 }}>{counts.maint} maintenance</span>
          </p>
        </div>
      </div>
      <div className="card" style={{ padding:'14px 18px', marginBottom:20, display:'flex', gap:12 }}>
        <select value={selHostel} onChange={e => setSelHostel(e.target.value)} style={{ width:200 }}>
          <option value="">All Hostels</option>
          {hostels.map(h => <option key={h.hostel_id} value={h.hostel_id}>{h.hostel_name}</option>)}
        </select>
        <select value={selStatus} onChange={e => setSelStatus(e.target.value)} style={{ width:200 }}>
          <option value="">All Statuses</option>
          <option>Available</option>
          <option>Full</option>
          <option>Under Maintenance</option>
        </select>
        <span style={{ display:'flex', alignItems:'center', fontSize:13, color:'var(--text-muted)' }}>{rooms.length} rooms</span>
      </div>
      {loading ? (
        <div style={{ padding:60, textAlign:'center', color:'var(--text-muted)' }}>Loading rooms…</div>
      ) : (
        Object.entries(grouped).map(([hostel, floors]) => (
          <div key={hostel} className="card" style={{ marginBottom:20, overflow:'hidden' }}>
            <div style={{ padding:'16px 22px', borderBottom:'1px solid var(--border)', background:'var(--surface-2)', display:'flex', alignItems:'center', gap:10 }}>
              <BedDouble size={18} color="var(--accent)" />
              <span style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:16 }}>{hostel}</span>
            </div>
            <div style={{ padding:20 }}>
              {Object.entries(floors).map(([floor, floorRooms]) => (
                <div key={floor} style={{ marginBottom:16 }}>
                  <div style={{ fontSize:11.5, fontWeight:700, color:'var(--text-muted)', letterSpacing:'0.07em', marginBottom:10 }}>{floor}</div>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(110px, 1fr))', gap:10 }}>
                    {floorRooms.map(r => <RoomCard key={r.room_id} room={r} onClick={setSelRoom} />)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  )
}
