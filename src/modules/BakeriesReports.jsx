import { useState } from 'react'
import SalesReports      from './reports/SalesReports.jsx'
import BakCashupReports  from './reports/BakCashupReports.jsx'
import BakStockReports   from './reports/BakStockReports.jsx'
import BakSummaryReports from './reports/BakSummaryReports.jsx'

const SUB = [
  { id: 'sales',   label: '🛒 Sales',    color: '#0A6C6B', desc: 'Daily, hourly, monthly & product sales' },
  { id: 'cashup',  label: '💰 Cashup',   color: '#166534', desc: 'Store cashup, till summary, petty cash' },
  { id: 'stock',   label: '📦 Stock',    color: '#1e40af', desc: 'Finished goods, raw materials, wastage, GRV' },
  { id: 'summary', label: '📊 Summary',  color: '#7c3aed', desc: 'Attendance, activity log, outlet performance' },
]

const MAP = { sales: SalesReports, cashup: BakCashupReports, stock: BakStockReports, summary: BakSummaryReports }

export default function BakeriesReports({ user, onBack }) {
  const [active, setActive] = useState(null)

  if (active) {
    const Module = MAP[active]
    return <Module user={user} onBack={() => setActive(null)} />
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', color: 'white' }}>
      <div style={{ backgroundColor: '#0A6C6B', padding: '12px 20px', display: 'flex', alignItems: 'center', gap: '14px', boxShadow: '0 2px 10px rgba(0,0,0,0.4)' }}>
        <button onClick={onBack} style={{ background: 'rgba(0,0,0,0.25)', border: 'none', borderRadius: '8px', color: 'white', padding: '7px 14px', cursor: 'pointer', fontSize: '14px', fontWeight: '700' }}>
          ← Back
        </button>
        <img src="/logo-main.png" alt="ShopFlow Bakeries" style={{ height: '36px', objectFit: 'contain' }} onError={e => { e.target.style.display = 'none' }} />
        <div>
          <h1 style={{ margin: 0, fontSize: '18px', fontWeight: '800' }}>Reports</h1>
          <p style={{ margin: 0, fontSize: '11px', color: '#99f6e4' }}>Select a report category</p>
        </div>
      </div>

      <div style={{ padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '14px' }}>
          {SUB.map(m => (
            <div key={m.id} onClick={() => setActive(m.id)}
              style={{ backgroundColor: m.color, padding: '28px 20px', borderRadius: '14px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', transition: 'transform 0.1s, filter 0.1s' }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.04)'; e.currentTarget.style.filter = 'brightness(1.15)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.filter = 'brightness(1)' }}>
              <p style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: '800' }}>{m.label}</p>
              <p style={{ margin: 0, fontSize: '12px', opacity: 0.85 }}>{m.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
