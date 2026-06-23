import { useState, useEffect } from 'react'
import Shell from '../../components/Shell.jsx'
import { KEYS, load, R, fmtDate, today } from '../../data/storage.js'

const startOfMonth = () => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10) }
const SUB = ['Daily Sales', 'Hourly Sales', 'Monthly Sales', 'By Product', 'Payment Breakdown']

export default function SalesReports({ user, onBack }) {
  const [active, setActive] = useState('Daily Sales')
  const [from, setFrom]     = useState(startOfMonth())
  const [to, setTo]         = useState(today())
  const [outletFilter, setOutletFilter] = useState('all')
  const [sales, setSales]   = useState([])
  const [outlets, setOutlets] = useState([])

  useEffect(() => {
    setSales(load(KEYS.SALES, []))
    setOutlets(load(KEYS.OUTLETS, []).filter(o => o.active))
  }, [])

  const filtered = sales.filter(s => {
    const d = (s.date || '').slice(0, 10)
    return d >= from && d <= to && (outletFilter === 'all' || s.outletId === outletFilter)
  })

  const totalRevenue = filtered.reduce((s, x) => s + x.total, 0)
  const totalUnits   = filtered.reduce((s, x) => s + x.qty, 0)

  const DateFilter = () => (
    <div style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px 16px', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
      {[['FROM', from, setFrom], ['TO', to, setTo]].map(([label, val, setter]) => (
        <div key={label}>
          <label style={{ fontSize: '10px', color: '#64748b', display: 'block', marginBottom: '3px' }}>{label}</label>
          <input type="date" value={val} onChange={e => setter(e.target.value)} style={{ padding: '7px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '7px', color: 'white', fontSize: '13px', outline: 'none' }} />
        </div>
      ))}
      <div>
        <label style={{ fontSize: '10px', color: '#64748b', display: 'block', marginBottom: '3px' }}>OUTLET</label>
        <select value={outletFilter} onChange={e => setOutletFilter(e.target.value)} style={{ padding: '7px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '7px', color: 'white', fontSize: '13px' }}>
          <option value="all">All Outlets</option>
          {outlets.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </div>
      <div style={{ display: 'flex', gap: '6px' }}>
        {[['Today', today(), today()], ['Week', (() => { const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString().slice(0, 10) })(), today()], ['Month', startOfMonth(), today()]].map(([l, f, t]) => (
          <button key={l} onClick={() => { setFrom(f); setTo(t) }} style={{ padding: '7px 10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '7px', color: '#94a3b8', cursor: 'pointer', fontSize: '11px', fontWeight: '600' }}>{l}</button>
        ))}
      </div>
    </div>
  )

  // Daily aggregation
  const dayMap = {}
  filtered.forEach(s => {
    const d = (s.date || '').slice(0, 10)
    if (!dayMap[d]) dayMap[d] = { date: d, count: 0, revenue: 0, cash: 0, card: 0, eft: 0, units: 0 }
    dayMap[d].count++
    dayMap[d].revenue += s.total
    dayMap[d].units += s.qty
    if (s.paymentMethod === 'cash') dayMap[d].cash += s.total
    else if (s.paymentMethod === 'card') dayMap[d].card += s.total
    else dayMap[d].eft += s.total
  })
  const byDay = Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date))
  const maxRev = byDay.length ? Math.max(...byDay.map(d => d.revenue)) : 1

  // Hourly
  const hourMap = {}
  filtered.forEach(s => {
    if (!s.date) return
    const h = new Date(s.date).getHours()
    const label = `${String(h).padStart(2, '0')}:00`
    if (!hourMap[label]) hourMap[label] = { hour: label, count: 0, revenue: 0 }
    hourMap[label].count++
    hourMap[label].revenue += s.total
  })
  const byHour = Object.values(hourMap).sort((a, b) => a.hour.localeCompare(b.hour))
  const maxHour = byHour.length ? Math.max(...byHour.map(h => h.revenue)) : 1

  // Monthly
  const monthMap = {}
  sales.forEach(s => {
    const m = (s.date || '').slice(0, 7)
    if (!m || (outletFilter !== 'all' && s.outletId !== outletFilter)) return
    if (!monthMap[m]) monthMap[m] = { month: m, count: 0, revenue: 0 }
    monthMap[m].count++
    monthMap[m].revenue += s.total
  })
  const byMonth = Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month))

  // By product
  const prodMap = {}
  filtered.forEach(s => {
    const key = `${s.productId}|${s.variant || ''}`
    if (!prodMap[key]) prodMap[key] = { name: s.name || `Product ${s.productId}`, variant: s.variant || '', count: 0, units: 0, revenue: 0 }
    prodMap[key].count++
    prodMap[key].units += s.qty
    prodMap[key].revenue += s.total
  })
  const byProd = Object.values(prodMap).sort((a, b) => b.revenue - a.revenue)

  // Payment breakdown
  const payMap = { cash: 0, card: 0, eft: 0 }
  filtered.forEach(s => { if (payMap[s.paymentMethod] !== undefined) payMap[s.paymentMethod] += s.total })

  const Bar = ({ value, max, color = '#0A6C6B' }) => (
    <div style={{ flex: 1, height: '6px', backgroundColor: '#334155', borderRadius: '3px', overflow: 'hidden' }}>
      <div style={{ width: `${Math.round((value / max) * 100)}%`, height: '100%', backgroundColor: color, borderRadius: '3px' }} />
    </div>
  )

  return (
    <Shell title="Sales Reports" onBack={onBack} accentColor="#0A6C6B">
      {/* Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginBottom: '16px' }}>
        {[
          { label: 'Total Revenue', value: R(totalRevenue), color: '#34d399' },
          { label: 'Transactions', value: filtered.length, color: '#60a5fa' },
          { label: 'Units Sold', value: totalUnits, color: '#a78bfa' },
          { label: 'Avg Sale', value: filtered.length ? R(totalRevenue / filtered.length) : R(0), color: '#fbbf24' },
        ].map(k => (
          <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: '800', color: k.color }}>{k.value}</p>
            <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
        {SUB.map(s => (
          <button key={s} onClick={() => setActive(s)} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', backgroundColor: active === s ? '#0A6C6B' : '#1e293b', color: active === s ? 'white' : '#94a3b8', fontWeight: '600', fontSize: '12px', cursor: 'pointer' }}>{s}</button>
        ))}
      </div>

      <DateFilter />

      {active === 'Daily Sales' && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
          {byDay.length === 0 ? <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No sales in this period</p> : (
            <>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Date', 'Transactions', 'Units', 'Cash', 'Card', 'EFT', 'Revenue', ''].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
                <tbody>
                  {[...byDay].reverse().map((d, i) => (
                    <tr key={d.date} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(d.date)}</td>
                      <td style={{ padding: '11px 14px' }}>{d.count}</td>
                      <td style={{ padding: '11px 14px', color: '#a78bfa' }}>{d.units}</td>
                      <td style={{ padding: '11px 14px' }}>{R(d.cash)}</td>
                      <td style={{ padding: '11px 14px' }}>{R(d.card)}</td>
                      <td style={{ padding: '11px 14px' }}>{R(d.eft)}</td>
                      <td style={{ padding: '11px 14px', fontWeight: '700', color: '#34d399' }}>{R(d.revenue)}</td>
                      <td style={{ padding: '11px 14px', width: '120px' }}><Bar value={d.revenue} max={maxRev} /></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ backgroundColor: '#0A6C6B22', borderTop: '2px solid #0A6C6B' }}>
                    <td colSpan={2} style={{ padding: '10px 14px', fontWeight: '800', color: '#34d399' }}>TOTALS</td>
                    <td style={{ padding: '10px 14px', fontWeight: '800', color: '#a78bfa' }}>{totalUnits}</td>
                    <td style={{ padding: '10px 14px', fontWeight: '800' }}>{R(byDay.reduce((s, d) => s + d.cash, 0))}</td>
                    <td style={{ padding: '10px 14px', fontWeight: '800' }}>{R(byDay.reduce((s, d) => s + d.card, 0))}</td>
                    <td style={{ padding: '10px 14px', fontWeight: '800' }}>{R(byDay.reduce((s, d) => s + d.eft, 0))}</td>
                    <td style={{ padding: '10px 14px', fontWeight: '800', color: '#34d399' }}>{R(totalRevenue)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </>
          )}
        </div>
      )}

      {active === 'Hourly Sales' && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
          {byHour.length === 0 ? <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No data</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Hour', 'Transactions', 'Revenue', ''].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
              <tbody>
                {byHour.map((h, i) => (
                  <tr key={h.hour} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                    <td style={{ padding: '11px 14px', fontFamily: 'monospace', color: '#94a3b8' }}>{h.hour}</td>
                    <td style={{ padding: '11px 14px' }}>{h.count}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#34d399' }}>{R(h.revenue)}</td>
                    <td style={{ padding: '11px 14px', width: '160px' }}><Bar value={h.revenue} max={maxHour} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {active === 'Monthly Sales' && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
          {byMonth.length === 0 ? <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No data</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Month', 'Transactions', 'Revenue'].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
              <tbody>
                {[...byMonth].reverse().map((m, i) => (
                  <tr key={m.month} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{m.month}</td>
                    <td style={{ padding: '11px 14px' }}>{m.count}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#34d399' }}>{R(m.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {active === 'By Product' && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
          {byProd.length === 0 ? <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No data</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Product', 'Variant', 'Transactions', 'Units', 'Revenue'].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
              <tbody>
                {byProd.map((p, i) => (
                  <tr key={i} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                    <td style={{ padding: '11px 14px', fontWeight: '600' }}>{p.name}</td>
                    <td style={{ padding: '11px 14px', color: '#64748b' }}>{p.variant || '—'}</td>
                    <td style={{ padding: '11px 14px' }}>{p.count}</td>
                    <td style={{ padding: '11px 14px', color: '#a78bfa' }}>{p.units}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#34d399' }}>{R(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {active === 'Payment Breakdown' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          {[
            { label: '💵 Cash', value: payMap.cash, color: '#34d399' },
            { label: '💳 Card', value: payMap.card, color: '#60a5fa' },
            { label: '🏦 EFT', value: payMap.eft, color: '#a78bfa' },
          ].map(p => (
            <div key={p.label} style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
              <p style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: '700' }}>{p.label}</p>
              <p style={{ margin: '0 0 8px', fontSize: '28px', fontWeight: '900', color: p.color }}>{R(p.value)}</p>
              <p style={{ margin: 0, color: '#64748b', fontSize: '13px' }}>{totalRevenue > 0 ? `${Math.round((p.value / totalRevenue) * 100)}% of total` : '0%'}</p>
            </div>
          ))}
        </div>
      )}
    </Shell>
  )
}
