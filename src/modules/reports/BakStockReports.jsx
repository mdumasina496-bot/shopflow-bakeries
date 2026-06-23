import { useState, useEffect } from 'react'
import Shell from '../../components/Shell.jsx'
import { KEYS, load, R, fmtDate, today } from '../../data/storage.js'

const startOfMonth = () => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10) }
const SUB = ['Finished Goods', 'Raw Materials', 'Wastage Log', 'GRV History']

export default function BakStockReports({ user, onBack }) {
  const [active, setActive]         = useState('Finished Goods')
  const [products, setProducts]     = useState([])
  const [rawMaterials, setRawMats]  = useState([])
  const [wastage, setWastage]       = useState([])
  const [grvs, setGrvs]             = useState([])
  const [from, setDateFrom]         = useState(startOfMonth())
  const [to, setDateTo]             = useState(today())

  useEffect(() => {
    setProducts(load(KEYS.PRODUCTS, []).filter(p => p.active))
    setRawMats(load(KEYS.RAW_MATERIALS, []))
    setWastage(load(KEYS.WASTAGE, []))
    setGrvs(load(KEYS.GRV, []))
  }, [])

  const filteredWaste = wastage.filter(w => w.date >= from && w.date <= to)
  const filteredGrv   = grvs.filter(g => g.date >= from && g.date <= to)

  return (
    <Shell title="Stock Reports" onBack={onBack} accentColor="#0A6C6B">
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {SUB.map(s => (
          <button key={s} onClick={() => setActive(s)} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', backgroundColor: active === s ? '#1e40af' : '#1e293b', color: active === s ? 'white' : '#94a3b8', fontWeight: '600', fontSize: '12px', cursor: 'pointer' }}>{s}</button>
        ))}
      </div>

      {(active === 'Wastage Log' || active === 'GRV History') && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px 16px', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {[['FROM', from, setDateFrom], ['TO', to, setDateTo]].map(([label, val, setter]) => (
            <div key={label}>
              <label style={{ fontSize: '10px', color: '#64748b', display: 'block', marginBottom: '3px' }}>{label}</label>
              <input type="date" value={val} onChange={e => setter(e.target.value)} style={{ padding: '7px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '7px', color: 'white', fontSize: '13px', outline: 'none' }} />
            </div>
          ))}
        </div>
      )}

      {active === 'Finished Goods' && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Product', 'SKU', 'Category', 'Cost Price', 'Retail Price', 'VAT', 'Active'].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
            <tbody>
              {products.map((p, i) => (
                <tr key={p.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                  <td style={{ padding: '11px 14px', fontWeight: '600' }}>{p.name}</td>
                  <td style={{ padding: '11px 14px', color: '#64748b', fontFamily: 'monospace', fontSize: '12px' }}>{p.sku}</td>
                  <td style={{ padding: '11px 14px' }}><span style={{ padding: '2px 8px', borderRadius: '20px', backgroundColor: '#334155', color: '#94a3b8', fontSize: '11px' }}>{p.category}</span></td>
                  <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{R(p.costPrice || 0)}</td>
                  <td style={{ padding: '11px 14px', fontWeight: '700', color: '#34d399' }}>{R(p.price)}</td>
                  <td style={{ padding: '11px 14px', color: '#64748b' }}>{p.vatRate > 0 ? `${p.vatRate * 100}%` : 'Zero-rated'}</td>
                  <td style={{ padding: '11px 14px' }}><span style={{ color: p.active ? '#4ade80' : '#dc2626', fontWeight: '700', fontSize: '12px' }}>{p.active ? 'Yes' : 'No'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {active === 'Raw Materials' && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Material', 'SKU', 'Category', 'Unit', 'Stock', 'Min Stock', 'Cost/Unit', 'Supplier', 'Status'].map(h => <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '10px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
            <tbody>
              {rawMaterials.map((r, i) => {
                const low = r.stockQty <= r.minStock
                return (
                  <tr key={r.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                    <td style={{ padding: '10px 12px', fontWeight: '600' }}>{r.name}</td>
                    <td style={{ padding: '10px 12px', color: '#64748b', fontFamily: 'monospace', fontSize: '11px' }}>{r.sku}</td>
                    <td style={{ padding: '10px 12px' }}><span style={{ padding: '2px 6px', borderRadius: '20px', backgroundColor: '#334155', color: '#94a3b8', fontSize: '11px' }}>{r.category}</span></td>
                    <td style={{ padding: '10px 12px', color: '#64748b' }}>{r.unit}</td>
                    <td style={{ padding: '10px 12px', fontWeight: '700', color: low ? '#f59e0b' : '#34d399' }}>{r.stockQty}</td>
                    <td style={{ padding: '10px 12px', color: '#64748b' }}>{r.minStock}</td>
                    <td style={{ padding: '10px 12px' }}>{R(r.costPerUnit)}</td>
                    <td style={{ padding: '10px 12px', color: '#64748b' }}>{r.supplier}</td>
                    <td style={{ padding: '10px 12px' }}><span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', backgroundColor: low ? '#78350f33' : '#14532d33', color: low ? '#fcd34d' : '#4ade80' }}>{low ? '⚠ Low' : 'OK'}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {active === 'Wastage Log' && (
        <div>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
            {[
              { label: 'Records', value: filteredWaste.length, color: '#94a3b8' },
              { label: 'Total Loss', value: R(filteredWaste.reduce((s, w) => s + w.totalCost, 0)), color: '#dc2626' },
              { label: 'Units Wasted', value: filteredWaste.reduce((s, w) => s + w.qty, 0), color: '#f59e0b' },
            ].map(k => (
              <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '12px 20px', textAlign: 'center' }}>
                <p style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: '800', color: k.color }}>{k.value}</p>
                <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
              </div>
            ))}
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
            {filteredWaste.length === 0 ? <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No wastage in this period</p> : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Date', 'Product', 'Qty', 'Reason', 'Cost Loss', 'Logged By'].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
                <tbody>
                  {[...filteredWaste].reverse().map((w, i) => (
                    <tr key={w.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(w.date)}</td>
                      <td style={{ padding: '11px 14px', fontWeight: '600' }}>{w.productName}</td>
                      <td style={{ padding: '11px 14px' }}>{w.qty}</td>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{w.reason}</td>
                      <td style={{ padding: '11px 14px', fontWeight: '700', color: '#dc2626' }}>{R(w.totalCost)}</td>
                      <td style={{ padding: '11px 14px', color: '#64748b' }}>{w.loggedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {active === 'GRV History' && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
          {filteredGrv.length === 0 ? <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No GRVs in this period</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Date', 'GRV No.', 'Supplier', 'Total', 'Received By'].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
              <tbody>
                {[...filteredGrv].reverse().map((g, i) => (
                  <tr key={g.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(g.date)}</td>
                    <td style={{ padding: '11px 14px', fontFamily: 'monospace', fontSize: '12px' }}>{g.grvNumber}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '600' }}>{g.supplierId}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#34d399' }}>{R(g.total)}</td>
                    <td style={{ padding: '11px 14px', color: '#64748b' }}>{g.receivedBy}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ backgroundColor: '#0A6C6B22', borderTop: '2px solid #0A6C6B' }}>
                  <td colSpan={3} style={{ padding: '10px 14px', fontWeight: '800', color: '#34d399' }}>TOTAL</td>
                  <td style={{ padding: '10px 14px', fontWeight: '800', color: '#34d399' }}>{R(filteredGrv.reduce((s, g) => s + g.total, 0))}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      )}
    </Shell>
  )
}
