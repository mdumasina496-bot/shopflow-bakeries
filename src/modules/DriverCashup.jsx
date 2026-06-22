import { useState, useEffect } from 'react'
import { load, save, KEYS, genId, R, fmtDate, fmtDateTime, today, nowISO, addAudit, exportCSV } from '../data/storage.js'
import Shell from '../components/Shell.jsx'

const TABS = ['Today\'s Load-outs', 'Cash-up', 'Driver Performance', 'History']

export default function DriverCashup({ user, onBack }) {
  const [tab, setTab]             = useState(0)
  const [fleet, setFleet]         = useState([])
  const [products, setProducts]   = useState([])
  const [lots, setLots]           = useState([])
  const [loadouts, setLoadouts]   = useState([])
  const [driverSales, setDriverSales] = useState([])
  const [cashups, setCashups]     = useState([])
  const [modal, setModal]         = useState(null)
  const [selLoadout, setSelLoadout] = useState(null)

  // Load-out form
  const [loForm, setLoForm] = useState({ truckId: '', items: [] })
  // Cash-up form
  const [cuForm, setCuForm] = useState({ loadoutId: '', cashCollected: '', notes: '' })
  const [salesLines, setSalesLines] = useState([])

  const load_ = () => {
    setFleet(load(KEYS.FLEET, []))
    setProducts(load(KEYS.PRODUCTS, []))
    setLots(load(KEYS.LOTS, []))
    setLoadouts(load(KEYS.DRIVER_LOADOUTS, []))
    setDriverSales(load(KEYS.DRIVER_SALES, []))
    setCashups(load(KEYS.CASHUPS, []))
  }
  useEffect(load_, [])

  const todayStr   = today()
  const productName = (id) => products.find(p => p.id === id)?.name || id
  const truckLabel  = (id) => fleet.find(t => t.id === id)?.plate || id
  const finishedLots = lots.filter(l => l.type === 'finished' && l.qtyRemaining > 0)

  const todayLoadouts = loadouts.filter(l => l.date === todayStr)
  const todayCashups  = cashups.filter(c => c.date === todayStr)

  // Filter by driver role
  const visibleLoadouts = user.role === 'driver'
    ? todayLoadouts.filter(l => l.driverId === user.id)
    : todayLoadouts

  const createLoadout = () => {
    if (!loForm.truckId || loForm.items.length === 0) return
    const all = load(KEYS.DRIVER_LOADOUTS, [])
    const newLo = {
      id: genId(), date: todayStr, truckId: loForm.truckId, driverId: user.id,
      status: 'out', items: loForm.items,
    }
    save(KEYS.DRIVER_LOADOUTS, [newLo, ...all])
    addAudit('Load-out Created', `Truck ${truckLabel(loForm.truckId)} — ${loForm.items.length} product line(s)`, user)
    load_()
    setModal(null)
    setLoForm({ truckId: '', items: [] })
  }

  const addLoItem = () => {
    if (!finishedLots.length || !products.length) return
    const lot   = finishedLots[0]
    const prod  = products.find(p => p.id === lot.productId)
    setLoForm(f => ({ ...f, items: [...f.items, { productId: lot.productId, lotId: lot.id, qty: 50, unitPrice: prod?.price || 0 }] }))
  }

  const submitCashup = () => {
    const lo = loadouts.find(l => l.id === cuForm.loadoutId)
    if (!lo) return
    const cashIn    = parseFloat(cuForm.cashCollected) || 0
    const expected  = salesLines.reduce((s, l) => s + (l.qtySold * l.unitPrice), 0)
    const variance  = cashIn - expected

    const ds = {
      id: genId(), loadoutId: lo.id, date: todayStr, truckId: lo.truckId, driverId: lo.driverId,
      sales: salesLines,
      cashCollected: cashIn, expectedCash: expected, variance, notes: cuForm.notes,
    }
    const cu = {
      id: genId(), loadoutId: lo.id, date: todayStr, truckId: lo.truckId, driverId: lo.driverId,
      totalLoaded: lo.items.reduce((s, i) => s + i.qty * i.unitPrice, 0),
      totalSold: expected,
      totalReturns: lo.items.reduce((s, i) => {
        const sl = salesLines.find(l => l.productId === i.productId)
        return s + ((i.qty - (sl?.qtySold || 0)) * i.unitPrice)
      }, 0),
      cashCollected: cashIn, cashExpected: expected, variance, status: 'submitted', notes: cuForm.notes,
    }
    const allLos = load(KEYS.DRIVER_LOADOUTS, [])
    save(KEYS.DRIVER_LOADOUTS, allLos.map(l => l.id === lo.id ? { ...l, status: 'cashed_up' } : l))
    save(KEYS.DRIVER_SALES, [ds, ...load(KEYS.DRIVER_SALES, [])])
    save(KEYS.CASHUPS, [cu, ...load(KEYS.CASHUPS, [])])
    addAudit('Cash-up Submitted', `Truck ${truckLabel(lo.truckId)} — ${R(cashIn)} collected`, user)
    load_()
    setModal(null)
    setCuForm({ loadoutId: '', cashCollected: '', notes: '' })
    setSalesLines([])
  }

  const openCashup = (lo) => {
    setSelLoadout(lo)
    setCuForm({ loadoutId: lo.id, cashCollected: '', notes: '' })
    setSalesLines(lo.items.map(i => ({ productId: i.productId, lotId: i.lotId, qtySold: i.qty, qtyReturned: 0, unitPrice: i.unitPrice })))
    setModal('cashup')
  }

  const exportReport = () => {
    const rows = cashups.map(c => [c.date, truckLabel(c.truckId), R(c.totalLoaded), R(c.totalSold), R(c.totalReturns), R(c.cashCollected), R(c.cashExpected), R(c.variance), c.status])
    exportCSV('driver_cashup_report.csv', ['Date', 'Truck', 'Total Loaded', 'Total Sold', 'Returns', 'Cash Collected', 'Cash Expected', 'Variance', 'Status'], rows)
  }

  const statusColor = { out: '#f59e0b', cashed_up: '#16a34a', loading: '#2563eb' }
  const statusLabel = { out: 'On Route', cashed_up: 'Cashed Up', loading: 'Loading' }

  return (
    <Shell title="Driver Truck Cash-up" subtitle="Load-outs · Sales Recording · Cash Reconciliation" onBack={onBack} user={user} accentColor="#b45309">

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid #334155' }}>
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} style={{
            padding: '10px 18px', border: 'none', borderBottom: `3px solid ${tab === i ? '#fbbf24' : 'transparent'}`,
            backgroundColor: 'transparent', color: tab === i ? '#fbbf24' : '#64748b',
            fontWeight: '700', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap',
          }}>{t}</button>
        ))}
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginBottom: '24px' }}>
        {[
          { label: 'Trucks Out Today',    value: todayLoadouts.filter(l => l.status === 'out').length,        color: '#f59e0b' },
          { label: 'Cash-ups Done',       value: todayCashups.length,                                         color: '#34d399' },
          { label: 'Total Cash In',       value: R(todayCashups.reduce((s, c) => s + c.cashCollected, 0)),    color: '#4ade80', big: true },
          { label: 'Total Variance',      value: R(todayCashups.reduce((s, c) => s + c.variance, 0)),         color: '#fbbf24' },
          { label: 'Trucks in Fleet',     value: fleet.length,                                                color: '#818cf8' },
        ].map(k => (
          <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 4px', fontSize: k.big ? '16px' : '22px', fontWeight: '800', color: k.color }}>{k.value}</p>
            <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
          </div>
        ))}
      </div>

      {/* TAB 0: Today's Load-outs */}
      {tab === 0 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#e2e8f0' }}>Today's Load-outs — {todayStr}</h2>
            {(user.role !== 'driver') && (
              <button onClick={() => { setLoForm({ truckId: fleet[0]?.id || '', items: [] }); setModal('loadout') }}
                style={{ padding: '9px 18px', backgroundColor: '#b45309', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
                + Create Load-out
              </button>
            )}
          </div>

          {visibleLoadouts.length === 0 ? (
            <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '40px', textAlign: 'center', color: '#475569' }}>
              No load-outs recorded today.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px' }}>
              {visibleLoadouts.map(lo => {
                const totalValue = lo.items.reduce((s, i) => s + i.qty * i.unitPrice, 0)
                const cu = cashups.find(c => c.loadoutId === lo.id)
                return (
                  <div key={lo.id} style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px', borderLeft: `4px solid ${statusColor[lo.status] || '#334155'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div>
                        <p style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#fbbf24' }}>{truckLabel(lo.truckId)}</p>
                        <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>{lo.date}</p>
                      </div>
                      <span style={{ backgroundColor: (statusColor[lo.status] || '#334155') + '22', color: statusColor[lo.status] || '#94a3b8', border: `1px solid ${(statusColor[lo.status] || '#334155')}44`, fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', height: 'fit-content' }}>
                        {statusLabel[lo.status] || lo.status}
                      </span>
                    </div>
                    <div style={{ marginBottom: '12px' }}>
                      {lo.items.map((item, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '4px 0', borderBottom: '1px solid #0f172a' }}>
                          <span style={{ color: '#e2e8f0' }}>{productName(item.productId)}</span>
                          <span style={{ color: '#94a3b8' }}>{item.qty} × {R(item.unitPrice)}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#34d399' }}>Load value: {R(totalValue)}</p>
                      {lo.status !== 'cashed_up' && (
                        <button onClick={() => openCashup(lo)}
                          style={{ padding: '7px 14px', backgroundColor: '#16a34a', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>
                          Cash Up
                        </button>
                      )}
                      {cu && <span style={{ fontSize: '13px', color: '#4ade80' }}>✓ {R(cu.cashCollected)}</span>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: Cash-up form (mobile-friendly) */}
      {tab === 1 && (
        <div style={{ maxWidth: '600px' }}>
          <h2 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '700' }}>Submit Cash-up</h2>
          {todayLoadouts.filter(l => l.status !== 'cashed_up').length === 0 ? (
            <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '40px', textAlign: 'center', color: '#475569' }}>
              All load-outs for today have been cashed up, or none exist.
            </div>
          ) : (
            todayLoadouts.filter(l => l.status !== 'cashed_up').map(lo => (
              <div key={lo.id} style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px', marginBottom: '14px' }}>
                <p style={{ margin: '0 0 4px', fontWeight: '800', fontSize: '16px', color: '#fbbf24' }}>{truckLabel(lo.truckId)}</p>
                <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#64748b' }}>Tap to begin cash-up for this truck</p>
                <button onClick={() => openCashup(lo)}
                  style={{ padding: '10px 24px', backgroundColor: '#b45309', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>
                  Start Cash-up →
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: Driver Performance */}
      {tab === 2 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>Daily Driver Performance</h2>
            <button onClick={exportReport} style={{ padding: '8px 16px', backgroundColor: '#065f46', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>
              ↓ Export CSV
            </button>
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '700px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Date', 'Truck', 'Loaded (R)', 'Sold (R)', 'Returns (R)', 'Cash In', 'Expected', 'Variance', 'Status'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...cashups].sort((a, b) => new Date(b.date) - new Date(a.date)).map(c => (
                  <tr key={c.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(c.date)}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#fbbf24' }}>{truckLabel(c.truckId)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0' }}>{R(c.totalLoaded)}</td>
                    <td style={{ padding: '11px 14px', color: '#34d399' }}>{R(c.totalSold)}</td>
                    <td style={{ padding: '11px 14px', color: '#f87171' }}>{R(c.totalReturns)}</td>
                    <td style={{ padding: '11px 14px', color: '#4ade80', fontWeight: '700' }}>{R(c.cashCollected)}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{R(c.cashExpected)}</td>
                    <td style={{ padding: '11px 14px', color: c.variance >= 0 ? '#4ade80' : '#ef4444', fontWeight: '700' }}>
                      {c.variance >= 0 ? '+' : ''}{R(c.variance)}
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: '#16a34a22', color: '#4ade80' }}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {cashups.length === 0 && (
                  <tr><td colSpan="9" style={{ padding: '40px', textAlign: 'center', color: '#475569' }}>No cash-ups recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: History */}
      {tab === 3 && (
        <div>
          <h2 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '700' }}>All Load-outs</h2>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '500px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Date', 'Truck', 'Items', 'Load Value', 'Status'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...loadouts].sort((a, b) => new Date(b.date) - new Date(a.date)).map(lo => (
                  <tr key={lo.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(lo.date)}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#fbbf24' }}>{truckLabel(lo.truckId)}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{lo.items.length} lines</td>
                    <td style={{ padding: '11px 14px', color: '#34d399' }}>{R(lo.items.reduce((s, i) => s + i.qty * i.unitPrice, 0))}</td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: (statusColor[lo.status] || '#334155') + '22', color: statusColor[lo.status] || '#94a3b8' }}>
                        {statusLabel[lo.status] || lo.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: Create Load-out */}
      {modal === 'loadout' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '540px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px' }}>Create Load-out</h3>
            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Truck</label>
              <select value={loForm.truckId} onChange={e => setLoForm(f => ({ ...f, truckId: e.target.value }))}
                style={{ width: '100%', padding: '10px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px' }}>
                {fleet.filter(t => t.status === 'active').map(t => <option key={t.id} value={t.id}>{t.plate} — {t.driver}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label style={{ fontSize: '12px', color: '#94a3b8' }}>Products to Load</label>
                <button onClick={addLoItem} style={{ padding: '5px 12px', backgroundColor: '#b45309', border: 'none', borderRadius: '6px', color: 'white', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>+ Add Line</button>
              </div>
              {loForm.items.map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                  <select value={item.productId} onChange={e => {
                    const prod = products.find(p => p.id === e.target.value)
                    const lot = finishedLots.find(l => l.productId === e.target.value)
                    setLoForm(f => ({ ...f, items: f.items.map((it, j) => j === i ? { ...it, productId: e.target.value, lotId: lot?.id || '', unitPrice: prod?.price || 0 } : it) }))
                  }} style={{ flex: 2, padding: '8px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', fontSize: '13px' }}>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <input type="number" value={item.qty} onChange={e => setLoForm(f => ({ ...f, items: f.items.map((it, j) => j === i ? { ...it, qty: +e.target.value } : it) }))}
                    style={{ flex: 1, padding: '8px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', fontSize: '13px' }} />
                  <button onClick={() => setLoForm(f => ({ ...f, items: f.items.filter((_, j) => j !== i) }))}
                    style={{ padding: '8px', backgroundColor: '#dc2626', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer', fontWeight: '700' }}>✕</button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
              <button onClick={createLoadout} style={{ flex: 1, padding: '12px', backgroundColor: '#b45309', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Dispatch Truck</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Cash-up */}
      {modal === 'cashup' && selLoadout && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '560px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: '18px' }}>Cash-up — {truckLabel(selLoadout.truckId)}</h3>
            <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: '13px' }}>{fmtDate(selLoadout.date)}</p>

            <p style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>Sales Recording</p>
            <div style={{ backgroundColor: '#0f172a', borderRadius: '10px', padding: '14px', marginBottom: '18px' }}>
              {salesLines.map((sl, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '8px', marginBottom: '10px', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', color: '#e2e8f0' }}>{productName(sl.productId)}</span>
                  <div>
                    <label style={{ fontSize: '10px', color: '#64748b', display: 'block' }}>Loaded</label>
                    <span style={{ fontSize: '13px', color: '#94a3b8' }}>{selLoadout.items.find(it => it.productId === sl.productId)?.qty || 0}</span>
                  </div>
                  <div>
                    <label style={{ fontSize: '10px', color: '#64748b', display: 'block' }}>Sold</label>
                    <input type="number" value={sl.qtySold} onChange={e => setSalesLines(ls => ls.map((l, j) => j === i ? { ...l, qtySold: +e.target.value, qtyReturned: selLoadout.items.find(it => it.productId === l.productId)?.qty - +e.target.value } : l))}
                      style={{ width: '100%', padding: '6px 8px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: 'white', fontSize: '13px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '10px', color: '#64748b', display: 'block' }}>Revenue</label>
                    <span style={{ fontSize: '13px', color: '#34d399', fontWeight: '700' }}>{R(sl.qtySold * sl.unitPrice)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ backgroundColor: '#0f172a', borderRadius: '10px', padding: '14px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ color: '#94a3b8', fontSize: '13px' }}>Expected Cash</span>
                <span style={{ color: '#e2e8f0', fontWeight: '700' }}>{R(salesLines.reduce((s, l) => s + l.qtySold * l.unitPrice, 0))}</span>
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Cash Collected (R)</label>
              <input type="number" value={cuForm.cashCollected} onChange={e => setCuForm(f => ({ ...f, cashCollected: e.target.value }))} placeholder="0.00"
                style={{ width: '100%', padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '16px', fontWeight: '700' }} />
            </div>
            <div style={{ marginBottom: '18px' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Notes</label>
              <input value={cuForm.notes} onChange={e => setCuForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any discrepancies or notes"
                style={{ width: '100%', padding: '10px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px' }} />
            </div>

            {cuForm.cashCollected && (
              <div style={{ backgroundColor: Math.abs(parseFloat(cuForm.cashCollected) - salesLines.reduce((s, l) => s + l.qtySold * l.unitPrice, 0)) > 10 ? '#dc26261a' : '#16a34a1a', border: `1px solid ${Math.abs(parseFloat(cuForm.cashCollected) - salesLines.reduce((s, l) => s + l.qtySold * l.unitPrice, 0)) > 10 ? '#dc262644' : '#16a34a44'}`, borderRadius: '8px', padding: '12px', marginBottom: '18px' }}>
                <p style={{ margin: 0, fontWeight: '700', color: parseFloat(cuForm.cashCollected) >= salesLines.reduce((s, l) => s + l.qtySold * l.unitPrice, 0) ? '#4ade80' : '#ef4444' }}>
                  Variance: {R(parseFloat(cuForm.cashCollected) - salesLines.reduce((s, l) => s + l.qtySold * l.unitPrice, 0))}
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
              <button onClick={submitCashup} style={{ flex: 1, padding: '12px', backgroundColor: '#16a34a', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Submit Cash-up ✓</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}
