// src/pages/DashboardPage.jsx
import { useEffect, useState } from 'react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Users, DoorOpen, GitBranch, MessageSquareWarning, TrendingUp, AlertCircle } from 'lucide-react'
import api from '../api/client'

const COLORS_PIE = ['#E8641A','#2EC4A9','#5B9CF6','#F5B740','#E05C6A']

function StatCard({ label, value, sub, icon: Icon, color }) {
  return (
    <div className="card fade-in" style={{ padding: '22px 24px', display: 'flex', alignItems: 'flex-start', gap: 16 }}>
      <div style={{ width: 46, height: 46, borderRadius: 12, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 28, fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>{value ?? '—'}</div>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 4 }}>{label}</div>
        {sub && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [summary, setSummary]  = useState(null)
  const [hostelStats, setHostelStats] = useState([])
  const [compStats, setCompStats]     = useState({ by_type: [], by_status: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/summary'),
      api.get('/dashboard/hostel-stats'),
      api.get('/complaints/stats/summary'),
    ]).then(([s, h, c]) => {
      setSummary(s.data.data)
      setHostelStats(h.data.data)
      setCompStats(c.data.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--text-muted)', fontSize: 15 }}>
      Loading dashboard…
    </div>
  )

  const occupancyData = hostelStats.map(h => ({
    name: h.hostel_name.replace(' Block','').replace(' Bhawan',''),
    occupied: parseInt(h.occupied_beds) || 0,
    free: parseInt(h.available_beds) || 0,
  }))

  const compTypeData = compStats.by_type.map(c => ({ name: c.complaint_type, value: parseInt(c.count) }))
  const compStatusData = compStats.by_status.map(c => ({ name: c.comp_status, value: parseInt(c.count) }))

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 800, color: 'var(--text-primary)' }}>Dashboard</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Hostel overview for academic year 2025–26</p>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 18, marginBottom: 28 }}>
        <StatCard icon={Users} color="#5B9CF6"
          label="Total Students" value={summary?.students?.total}
          sub="Registered in system" />
        <StatCard icon={DoorOpen} color="#2EC4A9"
          label="Available Beds" value={summary?.rooms?.free_beds}
          sub={`of ${summary?.rooms?.total_beds} total`} />
        <StatCard icon={GitBranch} color="#E8641A"
          label="Active Allocations" value={summary?.allocations?.active}
          sub="Currently residing" />
        <StatCard icon={MessageSquareWarning} color="#E05C6A"
          label="Open Complaints" value={
            (parseInt(summary?.complaints?.pending||0) + parseInt(summary?.complaints?.assigned||0) + parseInt(summary?.complaints?.in_progress||0))
          }
          sub={`${summary?.complaints?.resolved||0} resolved`} />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 18, marginBottom: 18 }}>
        {/* Occupancy bar chart */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, marginBottom: 20 }}>
            Hostel Occupancy
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={occupancyData} barCategoryGap="35%">
              <XAxis dataKey="name" tick={{ fontSize: 12, fontFamily: 'var(--font-body)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', fontSize: 13 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="occupied" fill="#E8641A" name="Occupied" radius={[4,4,0,0]} />
              <Bar dataKey="free"     fill="#2EC4A9" name="Available" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Complaint type pie */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, marginBottom: 20 }}>
            Complaints by Type
          </h3>
          {compTypeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={compTypeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                  {compTypeData.map((_, i) => <Cell key={i} fill={COLORS_PIE[i % COLORS_PIE.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No complaints yet
            </div>
          )}
        </div>
      </div>

      {/* Hostel table */}
      <div className="card" style={{ padding: 24 }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, marginBottom: 18 }}>
          Block-wise Summary
        </h3>
        <table>
          <thead>
            <tr>
              <th>Hostel</th><th>Type</th><th>Total Beds</th>
              <th>Occupied</th><th>Free</th><th>Occupancy %</th><th>Open Complaints</th>
            </tr>
          </thead>
          <tbody>
            {hostelStats.map(h => (
              <tr key={h.hostel_id}>
                <td style={{ fontWeight: 600 }}>{h.hostel_name}</td>
                <td>
                  <span className={`badge ${h.hostel_type === 'M' ? 'badge-active' : 'badge-assigned'}`}>
                    {h.hostel_type === 'M' ? 'Male' : 'Female'}
                  </span>
                </td>
                <td>{h.total_beds}</td>
                <td>{h.occupied_beds}</td>
                <td>{h.available_beds}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 3 }}>
                      <div style={{ width: `${h.occupancy_pct || 0}%`, height: '100%', background: h.occupancy_pct > 80 ? 'var(--danger)' : 'var(--accent)', borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 600, width: 36 }}>{h.occupancy_pct || 0}%</span>
                  </div>
                </td>
                <td>
                  <span className={`badge ${parseInt(h.open_complaints)>0 ? 'badge-pending' : 'badge-resolved'}`}>
                    {h.open_complaints || 0}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
