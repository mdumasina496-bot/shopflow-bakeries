import { useState, useEffect } from 'react'
import Shell from '../../components/Shell.jsx'
import { KEYS, load, R, fmtDate, fmtDateTime, today } from '../../data/storage.js'

const startOfMonth = () => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10) }
const SUB = ['Attendance', 'Activity Log', 'Outlet Performance']

export default function BakSummaryReports({ user, onBack }) {
  const [active, setActive]         = useState('Attendance')
  const [attendance, setAttendance] = useState([])
  const [auditLog, setAuditLog]     = useState([])
  const [sales, setSales]           = useState([])
  const [outlets, setOutlets]       = useState([])
  const [users, setUsers]           = useState([])
  const [dateFilter, setDateFilter] = useState(today())
  const [from, setFrom]             = useState(startOfMonth())
  const [to, setTo]                 = useState(today())

  useEffect(() => {
    setAttendance(load(KEYS.ATTENDANCE, []))
    setAuditLog(load(KEYS.AUDIT_LOG, []))
    setSales(load(KEYS.SALES, []))
    setOutlets(load(KEYS.OUTLETS, []).filter(o => o.active))
    setUsers(load(KEYS.USERS, []).filter(u => u.active !== false))
  }, [])

  const getHoursWorked = (userId, date) => {
    const records = attendance.filter(a => a.userId === userId && a.date === date).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    let total = 0
    for (let i = 0; i < records.length - 1; i += 2) {
      if (records[i].type === 'in' && records[i + 1]?.type === 'out')
        total += (new Date(records[i + 1].timestamp) - new Date(records[i].timestamp)) / 3600000
    }
    return total.toFixed(2)
  }

  const filteredLog = auditLog.filter(e => (e.ts || '').slice(0, 10) >= from && (e.ts || '').slice(0, 10) <= to)

  const outletStats = outlets.map(o => {
    const outletSales = sales.filter(s => s.outletId === o.id && (s.date || '').slice(0, 10) >= from && (s.date || '').slice(0, 10) <= to)
    return {
      ...o,
      count: outletSales.length,
      revenue: outletSales.reduce((s, x) => s + x.total, 0),
      units: outletSales.reduce((s, x) => s + x.qty, 0),
    }
  }).sort((a, b) => b.revenue - a.revenue)

  return (
    <Shell title="Summary Reports" onBack={onBack} accentColor="#0A6C6B">
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {SUB.map(s => (
          <button key={s} onClick={() => setActive(s)} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', backgroundColor: active === s ? '#7c3aed' : '#1e293b', color: active === s ? 'white' : '#94a3b8', fontWeight: '600', fontSize: '12px', cursor: 'pointer' }}>{s}</button>
        ))}
      </div>

      {active === 'Attendance' && (
        <div>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', alignItems: 'center' }}>
            <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}
              style={{ padding: '9px 14px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', outline: 'none' }} />
            <button onClick={() => setDateFilter(today())} style={{ padding: '9px 14px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontSize: '13px' }}>Today</button>
          </div>

          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', backgroundColor: '#0f172a', borderBottom: '1px solid #334155' }}>
              <span style={{ color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase' }}>Staff Summary — {fmtDate(dateFilter)}</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Staff', 'Role', 'Clock In', 'Clock Out', 'Hours'].map(h => <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
              <tbody>
                {users.map((u, i) => {
                  const recs = attendance.filter(a => a.userId === u.id && a.date === dateFilter).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
                  if (recs.length === 0) return null
                  const firstIn = recs.find(r => r.type === 'in')
                  const lastOut = [...recs].reverse().find(r => r.type === 'out')
                  const hours = getHoursWorked(u.id, dateFilter)
                  return (
                    <tr key={u.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                      <td style={{ padding: '10px 14px', fontWeight: '600' }}>{u.name}</td>
                      <td style={{ padding: '10px 14px', color: '#64748b', textTransform: 'capitalize' }}>{u.role?.replace('_', ' ')}</td>
                      <td style={{ padding: '10px 14px', color: '#4ade80', fontFamily: 'monospace' }}>{firstIn ? new Date(firstIn.timestamp).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                      <td style={{ padding: '10px 14px', color: '#fca5a5', fontFamily: 'monospace' }}>{lastOut ? new Date(lastOut.timestamp).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' }) : firstIn ? <span style={{ color: '#f59e0b' }}>Still In</span> : '—'}</td>
                      <td style={{ padding: '10px 14px', fontWeight: '700', color: '#34d399' }}>{hours}h</td>
                    </tr>
                  )
                }).filter(Boolean)}
              </tbody>
            </table>
            {users.every(u => attendance.filter(a => a.userId === u.id && a.date === dateFilter).length === 0) && (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No attendance records for {fmtDate(dateFilter)}</p>
            )}
          </div>
        </div>
      )}

      {active === 'Activity Log' && (
        <div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px 16px', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {[['FROM', from, setFrom], ['TO', to, setTo]].map(([label, val, setter]) => (
              <div key={label}>
                <label style={{ fontSize: '10px', color: '#64748b', display: 'block', marginBottom: '3px' }}>{label}</label>
                <input type="date" value={val} onChange={e => setter(e.target.value)} style={{ padding: '7px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '7px', color: 'white', fontSize: '13px', outline: 'none' }} />
              </div>
            ))}
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
            {filteredLog.length === 0 ? <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No activity in this period</p> : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Time', 'Action', 'Detail', 'User'].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
                <tbody>
                  {filteredLog.slice(0, 200).map((e, i) => (
                    <tr key={e.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                      <td style={{ padding: '10px 14px', color: '#94a3b8', fontFamily: 'monospace', fontSize: '12px', whiteSpace: 'nowrap' }}>{fmtDateTime(e.ts)}</td>
                      <td style={{ padding: '10px 14px' }}><span style={{ padding: '2px 8px', borderRadius: '20px', backgroundColor: '#0A6C6B33', color: '#34d399', fontSize: '11px', fontWeight: '700' }}>{e.action}</span></td>
                      <td style={{ padding: '10px 14px', color: '#94a3b8', fontSize: '12px' }}>{e.detail}</td>
                      <td style={{ padding: '10px 14px', color: '#64748b' }}>{e.user}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {active === 'Outlet Performance' && (
        <div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px 16px', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {[['FROM', from, setFrom], ['TO', to, setTo]].map(([label, val, setter]) => (
              <div key={label}>
                <label style={{ fontSize: '10px', color: '#64748b', display: 'block', marginBottom: '3px' }}>{label}</label>
                <input type="date" value={val} onChange={e => setter(e.target.value)} style={{ padding: '7px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '7px', color: 'white', fontSize: '13px', outline: 'none' }} />
              </div>
            ))}
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Outlet', 'Type', 'Transactions', 'Units Sold', 'Revenue'].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
              <tbody>
                {outletStats.map((o, i) => (
                  <tr key={o.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                    <td style={{ padding: '11px 14px', fontWeight: '600' }}>{o.name}</td>
                    <td style={{ padding: '11px 14px' }}><span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', backgroundColor: o.type === 'bakery' ? '#7c3aed33' : '#0A6C6B33', color: o.type === 'bakery' ? '#c4b5fd' : '#34d399' }}>{o.type}</span></td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{o.count}</td>
                    <td style={{ padding: '11px 14px', color: '#a78bfa' }}>{o.units}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#34d399' }}>{R(o.revenue)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ backgroundColor: '#0A6C6B22', borderTop: '2px solid #0A6C6B' }}>
                  <td colSpan={2} style={{ padding: '10px 14px', fontWeight: '800', color: '#34d399' }}>TOTALS</td>
                  <td style={{ padding: '10px 14px', fontWeight: '800' }}>{outletStats.reduce((s, o) => s + o.count, 0)}</td>
                  <td style={{ padding: '10px 14px', fontWeight: '800', color: '#a78bfa' }}>{outletStats.reduce((s, o) => s + o.units, 0)}</td>
                  <td style={{ padding: '10px 14px', fontWeight: '800', color: '#34d399' }}>{R(outletStats.reduce((s, o) => s + o.revenue, 0))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </Shell>
  )
}
