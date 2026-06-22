import { useState, useEffect } from 'react'
import { load, KEYS, fmtDate, fmtDateTime } from '../data/storage.js'
import Shell from '../components/Shell.jsx'

const TABS = ['Search by Batch/Lot', 'Search by Product', 'Recall Simulator', 'Audit Log']

const TimelineStep = ({ icon, title, subtitle, items, color, last }) => (
  <div style={{ display: 'flex', gap: '16px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: color + '22', border: `2px solid ${color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>{icon}</div>
      {!last && <div style={{ width: '2px', flex: 1, backgroundColor: '#334155', minHeight: '24px', margin: '4px 0' }} />}
    </div>
    <div style={{ flex: 1, paddingBottom: last ? 0 : '20px' }}>
      <p style={{ margin: '0 0 2px', fontWeight: '700', fontSize: '15px', color }}>{title}</p>
      {subtitle && <p style={{ margin: '0 0 8px', fontSize: '12px', color: '#64748b' }}>{subtitle}</p>}
      {items && items.length > 0 && (
        <div style={{ backgroundColor: '#0f172a', borderRadius: '8px', padding: '10px 14px' }}>
          {items.map((it, i) => (
            <p key={i} style={{ margin: '3px 0', fontSize: '12px', color: '#94a3b8' }}>• {it}</p>
          ))}
        </div>
      )}
    </div>
  </div>
)

export default function Traceability({ user, onBack }) {
  const [tab, setTab] = useState(0)

  // Data
  const [lots, setLots]         = useState([])
  const [batches, setBatches]   = useState([])
  const [products, setProducts] = useState([])
  const [rawMats, setRawMats]   = useState([])
  const [transfers, setTransfers] = useState([])
  const [loadouts, setLoadouts] = useState([])
  const [outlets, setOutlets]   = useState([])
  const [fleet, setFleet]       = useState([])
  const [auditLog, setAuditLog] = useState([])

  // Tab 0 — search by lot
  const [lotQuery, setLotQuery]   = useState('')
  const [lotResult, setLotResult] = useState(null)

  // Tab 1 — search by product
  const [selProduct, setSelProduct] = useState('')
  const [productLots, setProductLots] = useState([])

  // Tab 2 — recall simulator
  const [recallLotId, setRecallLotId]     = useState('')
  const [recallResult, setRecallResult]   = useState(null)
  const [recallRan, setRecallRan]         = useState(false)

  useEffect(() => {
    setLots(load(KEYS.LOTS, []))
    setBatches(load(KEYS.BATCHES, []))
    setProducts(load(KEYS.PRODUCTS, []))
    setRawMats(load(KEYS.RAW_MATERIALS, []))
    setTransfers(load(KEYS.TRANSFERS, []))
    setLoadouts(load(KEYS.DRIVER_LOADOUTS, []))
    setOutlets(load(KEYS.OUTLETS, []))
    setFleet(load(KEYS.FLEET, []))
    setAuditLog(load(KEYS.AUDIT_LOG, []))
  }, [tab])

  const productName  = (id) => products.find(p => p.id === id)?.name || id
  const rawName      = (id) => rawMats.find(r => r.id === id)?.name || id
  const outletName   = (id) => outlets.find(o => o.id === id)?.name || id
  const truckPlate   = (id) => fleet.find(t => t.id === id)?.plate || id

  const searchLot = () => {
    const q = lotQuery.trim().toUpperCase()
    const lot = lots.find(l => l.lotNumber.toUpperCase().includes(q))
    if (!lot) { setLotResult({ notFound: true }); return }

    if (lot.type === 'raw') {
      const linkedBatches = batches.filter(b => b.ingredientsUsed?.some(i => i.lotId === lot.id))
      const finishedLotIds = linkedBatches.map(b => b.finishedLotId).filter(Boolean)
      const finishedLots = lots.filter(l => finishedLotIds.includes(l.id))
      const distributedTo = []
      finishedLots.forEach(fl => {
        const t = transfers.filter(tr => tr.items?.some(i => i.lotId === fl.id))
        t.forEach(tr => distributedTo.push(`${outletName(tr.toOutletId)} — ${fl.lotNumber}`))
        const lo = loadouts.filter(l => l.items?.some(i => i.lotId === fl.id))
        lo.forEach(l => distributedTo.push(`Truck ${truckPlate(l.truckId)} — ${fl.lotNumber}`))
      })
      setLotResult({ type: 'raw', lot, linkedBatches, finishedLots, distributedTo })
    } else {
      const batch = batches.find(b => b.id === lot.batchId)
      const rawLotIds = batch?.ingredientsUsed?.map(i => i.lotId).filter(Boolean) || []
      const rawLots = lots.filter(l => rawLotIds.includes(l.id))
      const t = transfers.filter(tr => tr.items?.some(i => i.lotId === lot.id))
      const lo = loadouts.filter(l => l.items?.some(i => i.lotId === lot.id))
      setLotResult({ type: 'finished', lot, batch, rawLots, transfers: t, loadouts: lo })
    }
  }

  const searchProduct = (prodId) => {
    setSelProduct(prodId)
    if (!prodId) { setProductLots([]); return }
    const pl = lots.filter(l => l.type === 'finished' && l.productId === prodId)
    setProductLots(pl)
  }

  const runRecall = () => {
    if (!recallLotId) return
    const rawLot = lots.find(l => l.id === recallLotId)
    if (!rawLot) return

    const affectedBatches = batches.filter(b => b.ingredientsUsed?.some(i => i.lotId === recallLotId))
    const affectedFinishedLotIds = affectedBatches.map(b => b.finishedLotId).filter(Boolean)
    const affectedFinishedLots = lots.filter(l => affectedFinishedLotIds.includes(l.id))

    const affectedOutlets = new Set()
    const affectedTrucks  = new Set()
    let totalUnitsAtRisk  = 0

    affectedFinishedLots.forEach(fl => {
      const t = transfers.filter(tr => tr.items?.some(i => i.lotId === fl.id))
      t.forEach(tr => { affectedOutlets.add(outletName(tr.toOutletId)); totalUnitsAtRisk += tr.items?.find(i => i.lotId === fl.id)?.qty || 0 })
      const lo = loadouts.filter(l => l.items?.some(i => i.lotId === fl.id))
      lo.forEach(l => { affectedTrucks.add(truckPlate(l.truckId)); totalUnitsAtRisk += l.items?.find(i => i.lotId === fl.id)?.qty || 0 })
    })

    setRecallResult({
      rawLot, affectedBatches, affectedFinishedLots,
      affectedOutlets: [...affectedOutlets],
      affectedTrucks:  [...affectedTrucks],
      totalUnitsAtRisk,
    })
    setRecallRan(true)
  }

  const rawLots = lots.filter(l => l.type === 'raw')

  return (
    <Shell title="Traceability & Recall" subtitle="Full forward & backward traceability — lot to shelf" onBack={onBack} user={user} accentColor="#dc2626">

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid #334155' }}>
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} style={{
            padding: '10px 18px', border: 'none', borderBottom: `3px solid ${tab === i ? '#f87171' : 'transparent'}`,
            backgroundColor: 'transparent', color: tab === i ? '#f87171' : '#64748b',
            fontWeight: '700', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap',
          }}>{t}</button>
        ))}
      </div>

      {/* TAB 0: Search by Lot */}
      {tab === 0 && (
        <div style={{ maxWidth: '700px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: '700' }}>Search by Batch / Lot Number</h2>
          <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: '13px' }}>Enter a raw material lot number or finished goods lot number to trace its full journey.</p>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
            <input value={lotQuery} onChange={e => setLotQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchLot()}
              placeholder="e.g. LOT-FLR-240601 or FG-WL-240615-A"
              style={{ flex: 1, padding: '12px 16px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '10px', color: 'white', fontSize: '14px', outline: 'none' }} />
            <button onClick={searchLot} style={{ padding: '12px 24px', backgroundColor: '#dc2626', border: 'none', borderRadius: '10px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>
              Search
            </button>
          </div>

          {/* Quick picks */}
          <div style={{ marginBottom: '24px' }}>
            <p style={{ margin: '0 0 8px', fontSize: '12px', color: '#64748b' }}>Quick search:</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {lots.slice(0, 6).map(l => (
                <button key={l.id} onClick={() => { setLotQuery(l.lotNumber); setTimeout(searchLot, 50) }}
                  style={{ padding: '6px 12px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '20px', color: '#94a3b8', fontSize: '12px', cursor: 'pointer' }}>
                  {l.lotNumber}
                </button>
              ))}
            </div>
          </div>

          {lotResult?.notFound && (
            <div style={{ backgroundColor: '#dc26261a', border: '1px solid #dc262644', borderRadius: '12px', padding: '20px', color: '#f87171', textAlign: 'center' }}>
              No lot found matching "{lotQuery}". Check the lot number and try again.
            </div>
          )}

          {lotResult && !lotResult.notFound && (
            <div style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '24px' }}>
              <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Lot Number</p>
                  <p style={{ margin: '4px 0 0', fontSize: '20px', fontWeight: '800', color: '#f87171' }}>{lotResult.lot.lotNumber}</p>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#94a3b8' }}>
                    {lotResult.type === 'raw' ? rawName(lotResult.lot.rawMaterialId) : productName(lotResult.lot.productId)}
                    &nbsp;·&nbsp; Expiry: <span style={{ color: new Date(lotResult.lot.expiryDate) < new Date() ? '#ef4444' : '#34d399' }}>{fmtDate(lotResult.lot.expiryDate)}</span>
                    &nbsp;·&nbsp; Qty remaining: <strong>{lotResult.lot.qtyRemaining}</strong>
                  </p>
                </div>
                <span style={{ backgroundColor: lotResult.type === 'raw' ? '#1e40af22' : '#16a34a22', color: lotResult.type === 'raw' ? '#60a5fa' : '#4ade80', border: `1px solid ${lotResult.type === 'raw' ? '#1e40af44' : '#16a34a44'}`, fontSize: '12px', fontWeight: '700', padding: '4px 12px', borderRadius: '20px' }}>
                  {lotResult.type === 'raw' ? 'Raw Material' : 'Finished Goods'}
                </span>
              </div>

              <p style={{ margin: '0 0 20px', fontSize: '13px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Traceability Timeline</p>

              {lotResult.type === 'raw' && (
                <div>
                  <TimelineStep icon="📦" color="#60a5fa" title={`Received — ${lotResult.lot.lotNumber}`}
                    subtitle={`Supplier: ${lotResult.lot.supplier} · Received: ${fmtDate(lotResult.lot.receivedDate)}`}
                    items={[`Original qty: ${lotResult.lot.qty} units`, `Remaining: ${lotResult.lot.qtyRemaining} units`, `Expires: ${fmtDate(lotResult.lot.expiryDate)}`]} />
                  <TimelineStep icon="🍞" color="#a78bfa" title={`Used in ${lotResult.linkedBatches.length} production batch(es)`}
                    subtitle="Ingredient deducted from stock when batch started"
                    items={lotResult.linkedBatches.map(b => `${b.batchNumber} — ${b.actualQty || b.plannedQty} units produced`)} />
                  <TimelineStep icon="✅" color="#34d399" title={`Finished Goods Lots Created: ${lotResult.finishedLots.length}`}
                    subtitle="Finished lots linked to this raw material"
                    items={lotResult.finishedLots.map(fl => `${fl.lotNumber} — ${fl.qty} units · Exp: ${fmtDate(fl.expiryDate)}`)} />
                  <TimelineStep icon="🚚" color="#fbbf24" title={`Distributed to ${lotResult.distributedTo.length} location(s)`}
                    subtitle="Shops and trucks that received product from this raw material lot"
                    items={lotResult.distributedTo.length ? lotResult.distributedTo : ['No distribution records found']}
                    last />
                </div>
              )}

              {lotResult.type === 'finished' && (
                <div>
                  {lotResult.rawLots.length > 0 && (
                    <TimelineStep icon="📦" color="#60a5fa" title={`Raw Materials — ${lotResult.rawLots.length} lot(s)`}
                      subtitle="Source raw material lots used in this batch"
                      items={lotResult.rawLots.map(rl => `${rl.lotNumber} — ${rawName(rl.rawMaterialId)}`)} />
                  )}
                  <TimelineStep icon="🔨" color="#a78bfa" title={`Production Batch`}
                    subtitle={lotResult.batch ? `${lotResult.batch.batchNumber} · Started: ${fmtDateTime(lotResult.batch?.startTime)}` : 'Batch not found'}
                    items={lotResult.batch ? [`${lotResult.batch.actualQty || lotResult.batch.plannedQty} units produced`, `Completed: ${fmtDateTime(lotResult.batch.endTime)}`, `Cost/unit: R ${(lotResult.batch.costPerUnit || 0).toFixed(2)}`] : []} />
                  <TimelineStep icon="✅" color="#34d399" title={`Finished Lot — ${lotResult.lot.lotNumber}`}
                    subtitle={`${productName(lotResult.lot.productId)} · Produced: ${fmtDate(lotResult.lot.producedDate)}`}
                    items={[`Qty: ${lotResult.lot.qty} units`, `Remaining: ${lotResult.lot.qtyRemaining} units`, `Expires: ${fmtDate(lotResult.lot.expiryDate)}`]} />
                  {lotResult.transfers.length > 0 && (
                    <TimelineStep icon="🏪" color="#34d399" title={`Transferred to ${lotResult.transfers.length} outlet(s)`}
                      items={lotResult.transfers.map(t => `${outletName(t.toOutletId)} — ${t.items?.find(i => i.lotId === lotResult.lot.id)?.qty || '?'} units`)} />
                  )}
                  {lotResult.loadouts.length > 0 && (
                    <TimelineStep icon="🚚" color="#fbbf24" title={`Loaded on ${lotResult.loadouts.length} truck(s)`}
                      items={lotResult.loadouts.map(l => `Truck ${truckPlate(l.truckId)} — ${l.items?.find(i => i.lotId === lotResult.lot.id)?.qty || '?'} units`)} last />
                  )}
                  {lotResult.transfers.length === 0 && lotResult.loadouts.length === 0 && (
                    <TimelineStep icon="🏭" color="#475569" title="Still at Bakery Central" subtitle="Not yet distributed" last />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: Search by Product */}
      {tab === 1 && (
        <div>
          <h2 style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: '700' }}>Search by Product</h2>
          <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: '13px' }}>Select a product to see all finished goods lots and their current locations.</p>
          <select value={selProduct} onChange={e => searchProduct(e.target.value)}
            style={{ padding: '12px 16px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '10px', color: 'white', fontSize: '14px', marginBottom: '24px', minWidth: '280px' }}>
            <option value="">— Select a product —</option>
            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>

          {productLots.length > 0 && (
            <div style={{ backgroundColor: '#1e293b', borderRadius: '14px', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '600px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0f172a' }}>
                    {['Lot Number', 'Produced', 'Expires', 'Qty', 'Remaining', 'Status', 'Batch'].map(h => (
                      <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...productLots].sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate)).map(lot => {
                    const daysLeft = Math.floor((new Date(lot.expiryDate) - Date.now()) / 86400000)
                    const expired  = daysLeft < 0
                    const expiring = daysLeft <= 3 && !expired
                    const batch    = batches.find(b => b.id === lot.batchId)
                    return (
                      <tr key={lot.id} style={{ borderTop: '1px solid #0f172a', backgroundColor: expired ? '#dc26260a' : expiring ? '#f59e0b0a' : 'transparent' }}>
                        <td style={{ padding: '11px 14px', fontWeight: '700', color: '#e2e8f0', fontSize: '12px' }}>{lot.lotNumber}</td>
                        <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(lot.producedDate)}</td>
                        <td style={{ padding: '11px 14px', color: expired ? '#ef4444' : expiring ? '#fbbf24' : '#34d399', fontWeight: '600' }}>
                          {fmtDate(lot.expiryDate)}
                          {expiring && <span style={{ fontSize: '10px', marginLeft: '6px' }}>⚠ {daysLeft}d left</span>}
                          {expired  && <span style={{ fontSize: '10px', marginLeft: '6px' }}>EXPIRED</span>}
                        </td>
                        <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{lot.qty}</td>
                        <td style={{ padding: '11px 14px', color: '#e2e8f0', fontWeight: '600' }}>{lot.qtyRemaining}</td>
                        <td style={{ padding: '11px 14px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: lot.qtyRemaining === 0 ? '#33415522' : '#16a34a22', color: lot.qtyRemaining === 0 ? '#64748b' : '#4ade80' }}>
                            {lot.qtyRemaining === 0 ? 'Depleted' : 'In Stock'}
                          </span>
                        </td>
                        <td style={{ padding: '11px 14px', color: '#a78bfa', fontSize: '12px' }}>{batch?.batchNumber || '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {selProduct && productLots.length === 0 && (
            <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '40px', textAlign: 'center', color: '#475569' }}>
              No finished goods lots found for this product.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Recall Simulator */}
      {tab === 2 && (
        <div style={{ maxWidth: '800px' }}>
          <div style={{ backgroundColor: '#dc26261a', border: '1px solid #dc262644', borderRadius: '12px', padding: '16px 20px', marginBottom: '28px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <span style={{ fontSize: '20px', flexShrink: 0 }}>⚠️</span>
            <div>
              <p style={{ margin: '0 0 4px', fontWeight: '700', color: '#f87171' }}>Recall Simulator</p>
              <p style={{ margin: 0, fontSize: '13px', color: '#fca5a5' }}>
                Select a raw material lot to instantly see which production batches, finished goods, shops, and trucks would be affected by a recall. This is a simulation tool — no real recall is triggered.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
            <select value={recallLotId} onChange={e => { setRecallLotId(e.target.value); setRecallRan(false); setRecallResult(null) }}
              style={{ flex: 1, padding: '12px 16px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '10px', color: 'white', fontSize: '14px' }}>
              <option value="">— Select a raw material lot —</option>
              {rawLots.map(l => <option key={l.id} value={l.id}>{l.lotNumber} — {rawName(l.rawMaterialId)}</option>)}
            </select>
            <button onClick={runRecall} disabled={!recallLotId}
              style={{ padding: '12px 28px', backgroundColor: recallLotId ? '#dc2626' : '#334155', border: 'none', borderRadius: '10px', color: 'white', fontWeight: '800', cursor: recallLotId ? 'pointer' : 'default', fontSize: '14px', whiteSpace: 'nowrap' }}>
              RUN RECALL
            </button>
          </div>

          {recallRan && recallResult && (
            <div>
              {/* Impact summary */}
              <div style={{ backgroundColor: recallResult.affectedBatches.length > 0 ? '#dc26261a' : '#16a34a1a', border: `2px solid ${recallResult.affectedBatches.length > 0 ? '#dc2626' : '#16a34a'}`, borderRadius: '14px', padding: '24px', marginBottom: '24px' }}>
                <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Recall Impact Assessment</p>
                <p style={{ margin: '0 0 16px', fontSize: '20px', fontWeight: '800', color: recallResult.affectedBatches.length > 0 ? '#ef4444' : '#4ade80' }}>
                  {recallResult.affectedBatches.length > 0
                    ? `⚠ ${recallResult.affectedBatches.length} batch(es) AFFECTED`
                    : '✓ No batches affected by this lot'}
                </p>
                <p style={{ margin: '0 0 6px', fontSize: '13px', color: '#94a3b8' }}>
                  Raw material lot: <strong style={{ color: '#f87171' }}>{recallResult.rawLot.lotNumber}</strong>
                  &nbsp;— {rawName(recallResult.rawLot.rawMaterialId)}
                </p>

                {recallResult.affectedBatches.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginTop: '20px' }}>
                    {[
                      { label: 'Batches Affected',    value: recallResult.affectedBatches.length,     color: '#f87171' },
                      { label: 'Finished Lots',       value: recallResult.affectedFinishedLots.length, color: '#fbbf24' },
                      { label: 'Outlets Affected',    value: recallResult.affectedOutlets.length,      color: '#fb923c' },
                      { label: 'Trucks Affected',     value: recallResult.affectedTrucks.length,       color: '#f59e0b' },
                      { label: 'Est. Units at Risk',  value: recallResult.totalUnitsAtRisk,            color: '#ef4444' },
                    ].map(k => (
                      <div key={k.label} style={{ backgroundColor: '#0f172a', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
                        <p style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: '800', color: k.color }}>{k.value}</p>
                        <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {recallResult.affectedBatches.length > 0 && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                    {/* Affected batches */}
                    <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '18px' }}>
                      <p style={{ margin: '0 0 12px', fontWeight: '700', color: '#f87171', fontSize: '14px' }}>🔨 Affected Production Batches</p>
                      {recallResult.affectedBatches.map(b => (
                        <div key={b.id} style={{ backgroundColor: '#0f172a', borderRadius: '8px', padding: '10px', marginBottom: '8px' }}>
                          <p style={{ margin: '0 0 2px', fontWeight: '700', fontSize: '13px', color: '#e2e8f0' }}>{b.batchNumber}</p>
                          <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>{b.actualQty || b.plannedQty} units · {fmtDate(b.startTime)}</p>
                        </div>
                      ))}
                    </div>

                    {/* Finished lots */}
                    <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '18px' }}>
                      <p style={{ margin: '0 0 12px', fontWeight: '700', color: '#fbbf24', fontSize: '14px' }}>📦 Finished Goods Lots</p>
                      {recallResult.affectedFinishedLots.map(fl => (
                        <div key={fl.id} style={{ backgroundColor: '#0f172a', borderRadius: '8px', padding: '10px', marginBottom: '8px' }}>
                          <p style={{ margin: '0 0 2px', fontWeight: '700', fontSize: '13px', color: '#e2e8f0' }}>{fl.lotNumber}</p>
                          <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>{fl.qty} units · Exp: {fmtDate(fl.expiryDate)}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Distribution */}
                  {(recallResult.affectedOutlets.length > 0 || recallResult.affectedTrucks.length > 0) && (
                    <div style={{ backgroundColor: '#dc26261a', border: '1px solid #dc262644', borderRadius: '12px', padding: '18px', marginBottom: '16px' }}>
                      <p style={{ margin: '0 0 14px', fontWeight: '800', fontSize: '15px', color: '#ef4444' }}>RECALL AFFECTED LOCATIONS</p>
                      {recallResult.affectedOutlets.length > 0 && (
                        <>
                          <p style={{ margin: '0 0 8px', fontSize: '13px', fontWeight: '700', color: '#fca5a5' }}>🏪 Shops / Outlets:</p>
                          {recallResult.affectedOutlets.map(o => (
                            <p key={o} style={{ margin: '4px 0 4px 16px', fontSize: '13px', color: '#e2e8f0' }}>• {o}</p>
                          ))}
                        </>
                      )}
                      {recallResult.affectedTrucks.length > 0 && (
                        <>
                          <p style={{ margin: '14px 0 8px', fontSize: '13px', fontWeight: '700', color: '#fca5a5' }}>🚚 Trucks on Route:</p>
                          {recallResult.affectedTrucks.map(t => (
                            <p key={t} style={{ margin: '4px 0 4px 16px', fontSize: '13px', color: '#e2e8f0' }}>• {t}</p>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Audit Log */}
      {tab === 3 && (
        <div>
          <h2 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '700' }}>System Audit Log</h2>
          {auditLog.length === 0 ? (
            <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '40px', textAlign: 'center', color: '#475569' }}>
              No audit entries yet. Actions in Production and other modules will appear here.
            </div>
          ) : (
            <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '550px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0f172a' }}>
                    {['Timestamp', 'Action', 'Detail', 'User'].map(h => (
                      <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {auditLog.slice(0, 100).map(entry => (
                    <tr key={entry.id} style={{ borderTop: '1px solid #0f172a' }}>
                      <td style={{ padding: '10px 14px', color: '#64748b', whiteSpace: 'nowrap', fontSize: '12px' }}>{fmtDateTime(entry.ts)}</td>
                      <td style={{ padding: '10px 14px', color: '#60a5fa', fontWeight: '600' }}>{entry.action}</td>
                      <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{entry.detail}</td>
                      <td style={{ padding: '10px 14px', color: '#e2e8f0' }}>{entry.user}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Shell>
  )
}
