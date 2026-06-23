import { useState, useEffect } from 'react'
import Shell from '../components/Shell.jsx'
import { KEYS, load, save, R, genId, fmtDate, today } from '../data/storage.js'

const REASONS = ['Expired', 'Damaged', 'Over-baked', 'Mouldy', 'Returned', 'Theft', 'Quality Fail', 'Other']

export default function Wastage({ user, onBack }) {
  const [wastage, setWastage]   = useState([])
  const [products, setProducts] = useState([])
  const [form, setForm]         = useState({ productId: '', qty: '', reason: 'Expired', notes: '', date: today() })
  const [showForm, setShowForm] = useState(false)
  const [dateFrom, setDateFrom] = useState('')

  useEffect(() => {
    setWastage(load(KEYS.WASTAGE, []))
    setProducts(load(KEYS.PRODUCTS, []).filter(p => p.active))
  }, [])

  const submit = () => {
    const prod = products.find(p => p.id === form.productId)
    if (!prod) { alert('Select a product'); return }
    const qty = parseFloat(form.qty)
    if (!qty || qty <= 0) { alert('Enter a valid quantity'); return }

    const entry = {
      id: genId(),
      date: form.date,
      productId: prod.id,
      productName: prod.name,
      category: prod.category,
      qty,
      reason: form.reason,
      notes: form.notes,
      costPerUnit: prod.costPrice || 0,
      totalCost: qty * (prod.costPrice || 0),
      loggedBy: user.name,
      createdAt: new Date().toISOString(),
    }

    const allWaste = load(KEYS.WASTAGE, [])
    save(KEYS.WASTAGE, [...allWaste, entry])
    setWastage([...allWaste, entry])
    setForm({ productId: '', qty: '', reason: 'Expired', notes: '', date: today() })
    setShowForm(false)
  }

  const visible = wastage.filter(w => !dateFrom || w.date >= dateFrom)
  const totalCost = visible.reduce((s, w) => s + w.totalCost, 0)
  const totalUnits = visible.reduce((s, w) => s + w.qty, 0)

  const byReason = REASONS.map(r => ({
    reason: r,
    count: visible.filter(w => w.reason === r).length,
    cost: visible.filter(w => w.reason === r).reduce((s, w) => s + w.totalCost, 0),
  })).filter(r => r.count > 0)

  return (
    <Shell title="Wastage Log" subtitle="Log and track product waste" onBack={onBack} accentColor="#dc2626"
      actions={
        <button onClick={() => setShowForm(true)} style={{ padding: '8px 16px', backgroundColor: '#dc2626', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
          + Log Wastage
        </button>
      }>

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '420px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px' }}>Log Wastage</h3>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Product *</label>
              <select value={form.productId} onChange={e => setForm(x => ({ ...x, productId: e.target.value }))}
                style={{ width: '100%', padding: '10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box' }}>
                <option value="">Select product...</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.category})</option>)}
              </select>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Quantity *</label>
              <input type="number" value={form.qty} onChange={e => setForm(x => ({ ...x, qty: e.target.value }))} placeholder="0"
                style={{ width: '100%', padding: '10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Reason</label>
              <select value={form.reason} onChange={e => setForm(x => ({ ...x, reason: e.target.value }))}
                style={{ width: '100%', padding: '10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box' }}>
                {REASONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Date</label>
              <input type="date" value={form.date} onChange={e => setForm(x => ({ ...x, date: e.target.value }))}
                style={{ width: '100%', padding: '10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Notes</label>
              <input type="text" value={form.notes} onChange={e => setForm(x => ({ ...x, notes: e.target.value }))} placeholder="Optional..."
                style={{ width: '100%', padding: '10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} />
            </div>

            {form.productId && form.qty && (() => {
              const prod = products.find(p => p.id === form.productId)
              const cost = (prod?.costPrice || 0) * (parseFloat(form.qty) || 0)
              return cost > 0 ? (
                <div style={{ backgroundColor: '#7f1d1d33', border: '1px solid #7f1d1d', borderRadius: '8px', padding: '12px', marginBottom: '14px' }}>
                  <p style={{ margin: 0, color: '#fca5a5', fontSize: '14px', fontWeight: '700' }}>Cost impact: {R(cost)}</p>
                </div>
              ) : null
            })()}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer' }}>Cancel</button>
              <button onClick={submit} style={{ flex: 1, padding: '12px', backgroundColor: '#dc2626', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Log Wastage</button>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '20px' }}>
        {[
          { label: 'Total Records', value: visible.length, color: '#94a3b8' },
          { label: 'Total Cost Loss', value: R(totalCost), color: '#dc2626' },
          { label: 'Total Units', value: totalUnits.toLocaleString(), color: '#f59e0b' },
        ].map(s => (
          <div key={s.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: '800', color: s.color }}>{s.value}</p>
            <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{s.label}</p>
          </div>
        ))}
        {byReason.map(r => (
          <div key={r.reason} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: '800', color: '#f87171' }}>{R(r.cost)}</p>
            <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{r.reason} ({r.count})</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px', alignItems: 'center' }}>
        <div>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
            style={{ padding: '10px 14px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: dateFrom ? 'white' : '#64748b', fontSize: '14px', outline: 'none' }} />
        </div>
        {dateFrom && <button onClick={() => setDateFrom('')} style={{ padding: '10px 14px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontSize: '13px' }}>Clear Date</button>}
      </div>

      {/* Table */}
      <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
        {visible.length === 0 ? (
          <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No wastage records found</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {['Date', 'Product', 'Category', 'Qty', 'Reason', 'Cost Loss', 'Logged By'].map(h => (
                  <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...visible].reverse().map((w, i) => (
                <tr key={w.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                  <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(w.date)}</td>
                  <td style={{ padding: '11px 14px', fontWeight: '600' }}>{w.productName}</td>
                  <td style={{ padding: '11px 14px' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '20px', backgroundColor: '#334155', color: '#94a3b8', fontSize: '11px' }}>{w.category || '—'}</span>
                  </td>
                  <td style={{ padding: '11px 14px' }}>{w.qty}</td>
                  <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{w.reason}</td>
                  <td style={{ padding: '11px 14px', fontWeight: '700', color: w.totalCost > 0 ? '#dc2626' : '#64748b' }}>{R(w.totalCost)}</td>
                  <td style={{ padding: '11px 14px', color: '#64748b' }}>{w.loggedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {visible.length > 0 && (
          <div style={{ padding: '12px 14px', backgroundColor: '#0f172a', borderTop: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#64748b', fontSize: '13px' }}>{visible.length} records</span>
            <span style={{ fontWeight: '800', color: '#dc2626', fontSize: '15px' }}>Total loss: {R(totalCost)}</span>
          </div>
        )}
      </div>
    </Shell>
  )
}
