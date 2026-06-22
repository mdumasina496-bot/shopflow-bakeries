import { useState, useEffect } from 'react'
import { load, KEYS, R, fmtDate, today } from '../data/storage.js'
import { OUTLET_MOCK_STATS } from '../data/seed.js'
import Shell from '../components/Shell.jsx'

const TRUCK_STATUS_COLOR = { active: '#16a34a', maintenance: '#f59e0b', inactive: '#dc2626' }

export default function OwnerDashboard({ user, onBack, onLogout }) {
  const [outlets, setOutlets]   = useState([])
  const [fleet, setFleet]       = useState([])
  const [batches, setBatches]   = useState([])
  const [loadouts, setLoadouts] = useState([])
  const [cashups, setCashups]   = useState([])
  const [lots, setLots]         = useState([])

  useEffect(() => {
    setOutlets(load(KEYS.OUTLETS, []))
    setFleet(load(KEYS.FLEET, []))
    setBatches(load(KEYS.BATCHES, []))
    setLoadouts(load(KEYS.DRIVER_LOADOUTS, []))
    setCashups(load(KEYS.CASHUPS, []))
    setLots(load(KEYS.LOTS, []))
  }, [])

  const todayStr      = today()
  const activeBatches = batches.filter(b => b.status === 'in_progress').length
  const activeTrucks  = fleet.filter(f => f.status === 'active').length
  const trucksOut     = loadouts.filter(l => l.date === todayStr && l.status === 'out').length
  const cashedUp      = cashups.filter(c => c.date === todayStr).length
  const expiringLots  = lots.filter(l => {
    if (!l.expiryDate || l.qtyRemaining <= 0) return false
    const daysLeft = Math.floor((new Date(l.expiryDate) - Date.now()) / 86400000)
    return daysLeft <= 3 && daysLeft >= 0
  }).length

  const totalSalesToday  = OUTLET_MOCK_STATS.reduce((s, o) => s + o.salesToday, 0)
  const totalSalesMtd    = OUTLET_MOCK_STATS.reduce((s, o) => s + o.salesMtd, 0)
  const totalAlerts      = OUTLET_MOCK_STATS.reduce((s, o) => s + o.stockAlerts, 0)

  const outletMap    = Object.fromEntries(outlets.map(o => [o.id, o]))
  const retailOutlets = outlets.filter(o => o.type === 'retail')

  return (
    <Shell title="Multi-Outlet Dashboard" subtitle={`Live overview — ${new Date().toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
      onBack={onBack} user={user} accentColor="#1e3a5f"
      actions={
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={onBack} style={{ padding: '7px 16px', backgroundColor: 'rgba(0,0,0,0.3)', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>
            All Modules
          </button>
          <button onClick={onLogout} style={{ padding: '7px 16px', backgroundColor: 'rgba(0,0,0,0.3)', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>
            Log out
          </button>
        </div>
      }>

      {/* KPI Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '28px' }}>
        {[
          { label: 'Total Sales Today',     value: R(totalSalesToday),      color: '#34d399', big: true },
          { label: 'Month-to-Date Sales',   value: R(totalSalesMtd),        color: '#818cf8', big: true },
          { label: 'Active Batches',        value: activeBatches,           color: '#a78bfa' },
          { label: 'Trucks on Route',       value: `${trucksOut} / ${activeTrucks}`, color: '#f59e0b' },
          { label: 'Cash-ups Today',        value: `${cashedUp} / ${trucksOut || 1}`, color: '#34d399' },
          { label: 'Expiring Lots (≤3d)',   value: expiringLots,            color: expiringLots > 0 ? '#ef4444' : '#34d399' },
          { label: 'Stock Alerts',          value: totalAlerts,             color: totalAlerts > 0 ? '#f59e0b' : '#34d399' },
          { label: 'Open Outlets',          value: retailOutlets.length,    color: '#2563eb' },
        ].map(k => (
          <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 4px', fontSize: k.big ? '18px' : '22px', fontWeight: '800', color: k.color }}>{k.value}</p>
            <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
          </div>
        ))}
      </div>

      {/* Section title */}
      <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#94a3b8', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '1px' }}>
        All Outlets — Today's Performance
      </h2>

      {/* Outlet grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px', marginBottom: '32px' }}>
        {retailOutlets.map(outlet => {
          const stats = OUTLET_MOCK_STATS.find(s => s.outletId === outlet.id) || {}
          const truckToday = loadouts.find(l => l.date === todayStr && outletMap[l.truckId])
          return (
            <div key={outlet.id} style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '18px', border: `1px solid ${stats.stockAlerts > 0 ? '#f59e0b44' : '#334155'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div>
                  <p style={{ margin: 0, fontWeight: '700', fontSize: '14px' }}>{outlet.name}</p>
                  <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{outlet.address}</p>
                </div>
                <span style={{ backgroundColor: '#16a34a22', color: '#4ade80', border: '1px solid #16a34a44', fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '20px', whiteSpace: 'nowrap' }}>
                  {stats.status || 'open'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div style={{ backgroundColor: '#0f172a', borderRadius: '8px', padding: '10px' }}>
                  <p style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#34d399' }}>{R(stats.salesToday || 0)}</p>
                  <p style={{ margin: 0, fontSize: '10px', color: '#64748b' }}>Sales Today</p>
                </div>
                <div style={{ backgroundColor: '#0f172a', borderRadius: '8px', padding: '10px' }}>
                  <p style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#818cf8' }}>{R(stats.salesMtd || 0)}</p>
                  <p style={{ margin: 0, fontSize: '10px', color: '#64748b' }}>Month-to-Date</p>
                </div>
              </div>
              {stats.stockAlerts > 0 && (
                <div style={{ marginTop: '10px', backgroundColor: '#f59e0b1a', border: '1px solid #f59e0b44', borderRadius: '8px', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '14px' }}>⚠️</span>
                  <span style={{ fontSize: '12px', color: '#fbbf24' }}>{stats.stockAlerts} stock alert{stats.stockAlerts > 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Fleet overview */}
      <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#94a3b8', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '1px' }}>
        Fleet Status — {fleet.length} Trucks
      </h2>
      <div style={{ backgroundColor: '#1e293b', borderRadius: '14px', overflowX: 'auto', marginBottom: '32px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '600px' }}>
          <thead>
            <tr style={{ backgroundColor: '#0f172a' }}>
              {['Truck', 'Driver', 'Make', 'Status', 'Today'].map(h => (
                <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {fleet.map((tr, i) => {
              const lo = loadouts.find(l => l.date === todayStr && l.truckId === tr.id)
              const cu = cashups.find(c => c.date === todayStr && c.truckId === tr.id)
              return (
                <tr key={tr.id} style={{ borderTop: '1px solid #0f172a' }}>
                  <td style={{ padding: '11px 14px', fontWeight: '700', color: '#e2e8f0' }}>{tr.plate}</td>
                  <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{tr.driver}</td>
                  <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{tr.make} {tr.year}</td>
                  <td style={{ padding: '11px 14px' }}>
                    <span style={{ backgroundColor: TRUCK_STATUS_COLOR[tr.status] + '22', color: TRUCK_STATUS_COLOR[tr.status], border: `1px solid ${TRUCK_STATUS_COLOR[tr.status]}44`, fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', textTransform: 'capitalize' }}>
                      {tr.status}
                    </span>
                  </td>
                  <td style={{ padding: '11px 14px' }}>
                    {cu ? <span style={{ color: '#34d399', fontSize: '12px' }}>✓ Cashed up</span>
                     : lo ? <span style={{ color: '#f59e0b', fontSize: '12px' }}>On route</span>
                     : <span style={{ color: '#475569', fontSize: '12px' }}>Not deployed</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Production summary */}
      <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#94a3b8', marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '1px' }}>
        Today's Production Activity
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px', marginBottom: '20px' }}>
        {batches.slice(0, 4).map(b => (
          <div key={b.id} style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '16px', borderLeft: `4px solid ${b.status === 'completed' ? '#16a34a' : b.status === 'in_progress' ? '#f59e0b' : '#334155'}` }}>
            <p style={{ margin: '0 0 4px', fontWeight: '700', fontSize: '14px' }}>{b.batchNumber}</p>
            <p style={{ margin: '0 0 8px', fontSize: '12px', color: '#64748b' }}>{fmtDate(b.startTime)}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>Planned: <strong>{b.plannedQty}</strong> units</span>
              <span style={{ fontSize: '12px', backgroundColor: b.status === 'completed' ? '#16a34a22' : '#f59e0b22', color: b.status === 'completed' ? '#4ade80' : '#fbbf24', padding: '2px 8px', borderRadius: '20px', fontWeight: '600', textTransform: 'capitalize' }}>
                {b.status.replace('_', ' ')}
              </span>
            </div>
          </div>
        ))}
      </div>

    </Shell>
  )
}
