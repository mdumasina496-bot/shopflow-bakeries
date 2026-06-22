import { useState, useEffect } from 'react'
import { load, save, KEYS, genId, R, fmtDate, today, addAudit } from '../data/storage.js'
import Shell from '../components/Shell.jsx'

const TABS = ['Raw Materials', 'Finished Goods', 'GRV (Receiving)', 'Transfers']

export default function Inventory({ user, onBack }) {
  const [tab, setTab]           = useState(0)
  const [rawMats, setRawMats]   = useState([])
  const [products, setProducts] = useState([])
  const [lots, setLots]         = useState([])
  const [grv, setGrv]           = useState([])
  const [transfers, setTransfers] = useState([])
  const [outlets, setOutlets]   = useState([])
  const [modal, setModal]       = useState(null)
  const [form, setForm]         = useState({})

  const load_ = () => {
    setRawMats(load(KEYS.RAW_MATERIALS, []))
    setProducts(load(KEYS.PRODUCTS, []))
    setLots(load(KEYS.LOTS, []))
    setGrv(load(KEYS.GRV, []))
    setTransfers(load(KEYS.TRANSFERS, []))
    setOutlets(load(KEYS.OUTLETS, []))
  }
  useEffect(load_, [])

  const productName = (id) => products.find(p => p.id === id)?.name || id
  const rawName     = (id) => rawMats.find(r => r.id === id)?.name || id
  const outletName  = (id) => outlets.find(o => o.id === id)?.name || id

  const rawLots      = lots.filter(l => l.type === 'raw')
  const finishedLots = lots.filter(l => l.type === 'finished')

  const saveGrv = () => {
    const all = load(KEYS.GRV, [])
    const rms = load(KEYS.RAW_MATERIALS, [])
    const lotAll = load(KEYS.LOTS, [])
    const newGrv = {
      id: genId(), grvNumber: `GRV-${today().replace(/-/g,'')}${String(all.length + 1).padStart(3,'0')}`,
      date: today(), supplierId: form.supplier || '', receivedBy: user.name,
      items: [{ rawMaterialId: form.rawMaterialId, qty: +form.qty, unitCost: +form.unitCost, lotNumber: form.lotNumber }],
      total: +form.qty * +form.unitCost, notes: form.notes || '',
    }
    const newLot = {
      id: genId(), type: 'raw', rawMaterialId: form.rawMaterialId, lotNumber: form.lotNumber,
      receivedDate: today(), expiryDate: form.expiryDate || '',
      qty: +form.qty, qtyRemaining: +form.qty, supplier: form.supplier, notes: form.notes || '',
    }
    save(KEYS.GRV, [newGrv, ...all])
    save(KEYS.LOTS, [...lotAll, newLot])
    save(KEYS.RAW_MATERIALS, rms.map(r => r.id === form.rawMaterialId ? { ...r, stockQty: r.stockQty + +form.qty } : r))
    addAudit('GRV Received', `${form.lotNumber} — ${rawName(form.rawMaterialId)} qty ${form.qty}`, user)
    load_(); setModal(null); setForm({})
  }

  const saveTransfer = () => {
    const all = load(KEYS.TRANSFERS, [])
    const newT = {
      id: genId(), date: today(), fromOutletId: form.fromOutletId, toOutletId: form.toOutletId,
      items: [{ productId: form.productId, lotId: form.lotId, qty: +form.qty }],
      transferredBy: user.name, notes: form.notes || '',
    }
    save(KEYS.TRANSFERS, [newT, ...all])
    addAudit('Transfer', `${productName(form.productId)} qty ${form.qty} → ${outletName(form.toOutletId)}`, user)
    load_(); setModal(null); setForm({})
  }

  const inp = (label, field, type = 'text', placeholder = '') => (
    <div style={{ marginBottom: '12px' }}>
      <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>{label}</label>
      <input type={type} value={form[field] || ''} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} placeholder={placeholder}
        style={{ width: '100%', padding: '10px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
    </div>
  )
  const selF = (label, field, options) => (
    <div style={{ marginBottom: '12px' }}>
      <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>{label}</label>
      <select value={form[field] || ''} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
        style={{ width: '100%', padding: '10px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px' }}>
        <option value="">— Select —</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )

  return (
    <Shell title="Inventory & Warehouse" subtitle="Raw Materials · Finished Goods · FEFO · GRV · Transfers" onBack={onBack} user={user} accentColor="#1e40af">
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid #334155' }}>
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} style={{ padding: '10px 16px', border: 'none', borderBottom: `3px solid ${tab === i ? '#60a5fa' : 'transparent'}`, backgroundColor: 'transparent', color: tab === i ? '#60a5fa' : '#64748b', fontWeight: '700', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}>{t}</button>
        ))}
      </div>

      {/* RAW MATERIALS */}
      {tab === 0 && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '20px' }}>
            {[
              { label: 'Raw Materials', value: rawMats.length, color: '#60a5fa' },
              { label: 'Low Stock',     value: rawMats.filter(r => r.stockQty <= r.minStock && r.stockQty > 0).length, color: '#f59e0b' },
              { label: 'Out of Stock',  value: rawMats.filter(r => r.stockQty <= 0).length, color: '#ef4444' },
              { label: 'Lots Tracked', value: rawLots.length, color: '#a78bfa' },
            ].map(k => (
              <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
                <p style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: '800', color: k.color }}>{k.value}</p>
                <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
              </div>
            ))}
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '700px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Material', 'SKU', 'Category', 'Stock', 'Min Stock', 'Value', 'Supplier', 'Status'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rawMats.map(r => {
                  const low = r.stockQty > 0 && r.stockQty <= r.minStock
                  const out = r.stockQty <= 0
                  return (
                    <tr key={r.id} style={{ borderTop: '1px solid #0f172a', backgroundColor: out ? '#dc26260a' : low ? '#f59e0b0a' : 'transparent' }}>
                      <td style={{ padding: '11px 14px', fontWeight: '600', color: '#e2e8f0' }}>{r.name}</td>
                      <td style={{ padding: '11px 14px', color: '#64748b', fontSize: '12px' }}>{r.sku}</td>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{r.category}</td>
                      <td style={{ padding: '11px 14px', fontWeight: '700', color: out ? '#ef4444' : low ? '#fbbf24' : '#34d399' }}>{r.stockQty} {r.unit}s</td>
                      <td style={{ padding: '11px 14px', color: '#64748b' }}>{r.minStock}</td>
                      <td style={{ padding: '11px 14px', color: '#818cf8' }}>{R(r.stockQty * r.costPerUnit)}</td>
                      <td style={{ padding: '11px 14px', color: '#94a3b8', fontSize: '12px' }}>{r.supplier}</td>
                      <td style={{ padding: '11px 14px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: out ? '#dc262622' : low ? '#f59e0b22' : '#16a34a22', color: out ? '#f87171' : low ? '#fbbf24' : '#4ade80' }}>
                          {out ? 'Out of Stock' : low ? 'Low Stock' : 'OK'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* FEFO lots */}
          <h3 style={{ margin: '24px 0 12px', fontSize: '14px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>FEFO — Lots by Expiry (use oldest first)</h3>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '600px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Lot Number', 'Material', 'Received', 'Expiry', 'Remaining', 'Supplier', 'Priority'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...rawLots].sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate)).filter(l => l.qtyRemaining > 0).map((lot, i) => {
                  const daysLeft = Math.floor((new Date(lot.expiryDate) - Date.now()) / 86400000)
                  const expired  = daysLeft < 0
                  const urgent   = daysLeft <= 7 && !expired
                  return (
                    <tr key={lot.id} style={{ borderTop: '1px solid #0f172a', backgroundColor: expired ? '#dc26260a' : urgent ? '#f59e0b0a' : 'transparent' }}>
                      <td style={{ padding: '10px 14px', fontWeight: '600', fontSize: '12px', color: '#e2e8f0' }}>{lot.lotNumber}</td>
                      <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{rawName(lot.rawMaterialId)}</td>
                      <td style={{ padding: '10px 14px', color: '#64748b' }}>{fmtDate(lot.receivedDate)}</td>
                      <td style={{ padding: '10px 14px', color: expired ? '#ef4444' : urgent ? '#fbbf24' : '#34d399', fontWeight: '600' }}>
                        {fmtDate(lot.expiryDate)} {urgent && !expired && `⚠ ${daysLeft}d`}{expired && '(EXPIRED)'}
                      </td>
                      <td style={{ padding: '10px 14px', color: '#e2e8f0' }}>{lot.qtyRemaining}</td>
                      <td style={{ padding: '10px 14px', color: '#64748b', fontSize: '12px' }}>{lot.supplier}</td>
                      <td style={{ padding: '10px 14px' }}>
                        {i === 0 && <span style={{ backgroundColor: '#dc262622', color: '#f87171', border: '1px solid #dc262644', fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px' }}>USE FIRST</span>}
                        {i > 0 && <span style={{ color: '#475569', fontSize: '12px' }}>#{i + 1}</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FINISHED GOODS */}
      {tab === 1 && (
        <div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '650px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Lot Number', 'Product', 'Produced', 'Expiry', 'Qty', 'Remaining', 'Status'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...finishedLots].sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate)).map(lot => {
                  const daysLeft = Math.floor((new Date(lot.expiryDate) - Date.now()) / 86400000)
                  const expired  = daysLeft < 0
                  const expiring = daysLeft <= 3 && !expired
                  return (
                    <tr key={lot.id} style={{ borderTop: '1px solid #0f172a', backgroundColor: expired ? '#dc26260a' : expiring ? '#f59e0b0a' : 'transparent' }}>
                      <td style={{ padding: '11px 14px', fontWeight: '600', fontSize: '12px', color: '#e2e8f0' }}>{lot.lotNumber}</td>
                      <td style={{ padding: '11px 14px', color: '#a78bfa' }}>{productName(lot.productId)}</td>
                      <td style={{ padding: '11px 14px', color: '#64748b' }}>{fmtDate(lot.producedDate)}</td>
                      <td style={{ padding: '11px 14px', color: expired ? '#ef4444' : expiring ? '#fbbf24' : '#34d399', fontWeight: '600' }}>
                        {fmtDate(lot.expiryDate)}{expiring && ` ⚠ ${daysLeft}d`}{expired && ' EXPIRED'}
                      </td>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{lot.qty}</td>
                      <td style={{ padding: '11px 14px', fontWeight: '700', color: lot.qtyRemaining > 0 ? '#e2e8f0' : '#475569' }}>{lot.qtyRemaining}</td>
                      <td style={{ padding: '11px 14px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: lot.qtyRemaining === 0 ? '#33415522' : '#16a34a22', color: lot.qtyRemaining === 0 ? '#64748b' : '#4ade80' }}>
                          {lot.qtyRemaining === 0 ? 'Depleted' : 'In Stock'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* GRV */}
      {tab === 2 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>Goods Received Vouchers</h2>
            <button onClick={() => { setForm({ rawMaterialId: rawMats[0]?.id || '' }); setModal('grv') }}
              style={{ padding: '9px 18px', backgroundColor: '#1e40af', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
              + Receive Stock
            </button>
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '600px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['GRV #', 'Date', 'Supplier', 'Items', 'Total', 'Received By'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...grv].sort((a, b) => new Date(b.date) - new Date(a.date)).map(g => (
                  <tr key={g.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#60a5fa', fontSize: '12px' }}>{g.grvNumber}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(g.date)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0' }}>{g.supplierId}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{g.items.length} line(s)</td>
                    <td style={{ padding: '11px 14px', color: '#34d399', fontWeight: '700' }}>{R(g.total)}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{g.receivedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TRANSFERS */}
      {tab === 3 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>Stock Transfers</h2>
            <button onClick={() => { setForm({ fromOutletId: 'o0', toOutletId: outlets.find(o => o.id !== 'o0')?.id || '', productId: products[0]?.id || '', lotId: finishedLots[0]?.id || '', qty: '50' }); setModal('transfer') }}
              style={{ padding: '9px 18px', backgroundColor: '#1e40af', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
              + New Transfer
            </button>
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '600px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Date', 'From', 'To', 'Items', 'By'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...transfers].sort((a, b) => new Date(b.date) - new Date(a.date)).map(t => (
                  <tr key={t.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(t.date)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0' }}>{outletName(t.fromOutletId)}</td>
                    <td style={{ padding: '11px 14px', color: '#60a5fa' }}>{outletName(t.toOutletId)}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{t.items.map(i => `${productName(i.productId)} ×${i.qty}`).join(', ')}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{t.transferredBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: GRV */}
      {modal === 'grv' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '480px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px' }}>Receive Stock (GRV)</h3>
            {selF('Raw Material', 'rawMaterialId', rawMats.map(r => ({ value: r.id, label: r.name })))}
            {inp('Lot Number', 'lotNumber', 'text', 'e.g. LOT-FLR-240620')}
            {inp('Qty Received', 'qty', 'number', '0')}
            {inp('Unit Cost (R)', 'unitCost', 'number', '0')}
            {inp('Expiry Date', 'expiryDate', 'date')}
            {inp('Supplier', 'supplier', 'text', 'Supplier name')}
            {inp('Notes', 'notes', 'text')}
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
              <button onClick={saveGrv} style={{ flex: 1, padding: '12px', backgroundColor: '#1e40af', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Save GRV</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Transfer */}
      {modal === 'transfer' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '480px', width: '100%' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px' }}>New Stock Transfer</h3>
            {selF('From', 'fromOutletId', outlets.map(o => ({ value: o.id, label: o.name })))}
            {selF('To', 'toOutletId', outlets.map(o => ({ value: o.id, label: o.name })))}
            {selF('Product', 'productId', products.map(p => ({ value: p.id, label: p.name })))}
            {selF('Lot', 'lotId', finishedLots.filter(l => l.productId === form.productId).map(l => ({ value: l.id, label: `${l.lotNumber} (${l.qtyRemaining} remaining)` })))}
            {inp('Quantity', 'qty', 'number')}
            {inp('Notes', 'notes', 'text')}
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
              <button onClick={saveTransfer} style={{ flex: 1, padding: '12px', backgroundColor: '#1e40af', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Transfer</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}
