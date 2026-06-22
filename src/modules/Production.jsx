import { useState, useEffect } from 'react'
import { load, save, KEYS, genId, R, fmtDate, fmtDateTime, today, nowISO, addAudit } from '../data/storage.js'
import Shell from '../components/Shell.jsx'

const btn = (label, onClick, color = '#2563eb', small = false) => (
  <button onClick={onClick} style={{
    padding: small ? '7px 14px' : '10px 18px',
    backgroundColor: color, border: 'none', borderRadius: '8px',
    color: color === '#0f172a' ? '#94a3b8' : 'white',
    fontWeight: '700', fontSize: small ? '12px' : '13px', cursor: 'pointer', whiteSpace: 'nowrap',
  }}>{label}</button>
)

const inp = (label, value, onChange, type = 'text', placeholder = '') => (
  <div style={{ marginBottom: '14px' }}>
    <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>{label}</label>
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{ width: '100%', padding: '10px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
  </div>
)

const sel = (label, value, onChange, options) => (
  <div style={{ marginBottom: '14px' }}>
    <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>{label}</label>
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{ width: '100%', padding: '10px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px' }}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
)

const TABS = ['Batch Planning', 'Recipes', 'Batch History']

export default function Production({ user, onBack }) {
  const [tab, setTab]           = useState(0)
  const [recipes, setRecipes]   = useState([])
  const [batches, setBatches]   = useState([])
  const [products, setProducts] = useState([])
  const [rawMats, setRawMats]   = useState([])
  const [modal, setModal]       = useState(null) // 'new_batch' | 'view_recipe' | 'scale_recipe' | 'complete_batch'
  const [selRecipe, setSelRecipe]  = useState(null)
  const [scaleFactor, setScaleFactor] = useState('1')
  const [batchForm, setBatchForm]  = useState({ recipeId: '', scaleFactor: '1', notes: '' })
  const [completingBatch, setCompletingBatch] = useState(null)
  const [actualQty, setActualQty] = useState('')

  const load_ = () => {
    setRecipes(load(KEYS.RECIPES, []))
    setBatches(load(KEYS.BATCHES, []))
    setProducts(load(KEYS.PRODUCTS, []))
    setRawMats(load(KEYS.RAW_MATERIALS, []))
  }

  useEffect(load_, [])

  const productName = (id) => products.find(p => p.id === id)?.name || id
  const rawName     = (id) => rawMats.find(r => r.id === id)?.name || id
  const recipe      = (id) => recipes.find(r => r.id === id)

  const scaledIngredients = (rec, factor) =>
    (rec?.ingredients || []).map(ing => ({ ...ing, scaledQty: +(ing.qty * factor).toFixed(3) }))

  const batchCost = (rec, factor) => {
    if (!rec) return 0
    return rec.ingredients.reduce((sum, ing) => {
      const rm = rawMats.find(r => r.id === ing.rawMaterialId)
      return sum + (rm ? rm.costPerUnit * ing.qty * factor : 0)
    }, 0)
  }

  const startBatch = () => {
    const rec = recipe(batchForm.recipeId)
    if (!rec) return
    const factor = parseFloat(batchForm.scaleFactor) || 1
    const batches_ = load(KEYS.BATCHES, [])
    const newBatch = {
      id: genId(), batchNumber: `BATCH-${rec.productId.toUpperCase()}-${today().replace(/-/g,'')}-${String(batches_.length + 1).padStart(3,'0')}`,
      recipeId: rec.id, productId: rec.productId,
      scaleFactor: factor, plannedQty: rec.baseQty * factor, actualQty: 0,
      status: 'in_progress',
      startTime: nowISO(), endTime: null,
      operatorId: user.id, finishedLotId: null,
      ingredientsUsed: scaledIngredients(rec, factor).map(ing => ({ rawMaterialId: ing.rawMaterialId, lotId: null, qty: ing.scaledQty })),
      totalCost: batchCost(rec, factor), costPerUnit: 0, notes: batchForm.notes,
    }
    save(KEYS.BATCHES, [newBatch, ...batches_])
    addAudit('Batch Started', `${newBatch.batchNumber} — ${rec.name} x${factor}`, user)
    load_()
    setModal(null)
    setBatchForm({ recipeId: '', scaleFactor: '1', notes: '' })
  }

  const completeBatch = (batch) => {
    const qty = parseFloat(actualQty) || batch.plannedQty
    const all = load(KEYS.BATCHES, [])
    const lots_ = load(KEYS.LOTS, [])
    const lotNum = `FG-${batch.productId.toUpperCase()}-${today().replace(/-/g,'')}-${String(lots_.length + 1).padStart(3,'0')}`
    const newLot = {
      id: genId(), type: 'finished', productId: batch.productId, lotNumber: lotNum,
      producedDate: today(), expiryDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      qty, qtyRemaining: qty, batchId: batch.id, notes: '',
    }
    const rec = recipe(batch.recipeId)
    const costPer = rec ? batchCost(rec, batch.scaleFactor) / qty : 0
    save(KEYS.LOTS, [...lots_, newLot])
    save(KEYS.BATCHES, all.map(b => b.id === batch.id ? { ...b, status: 'completed', actualQty: qty, endTime: nowISO(), finishedLotId: newLot.id, costPerUnit: costPer } : b))
    // Deduct raw materials
    const rms = load(KEYS.RAW_MATERIALS, [])
    if (rec) {
      save(KEYS.RAW_MATERIALS, rms.map(rm => {
        const ing = rec.ingredients.find(i => i.rawMaterialId === rm.id)
        if (!ing) return rm
        return { ...rm, stockQty: Math.max(0, rm.stockQty - ing.qty * batch.scaleFactor) }
      }))
    }
    addAudit('Batch Completed', `${batch.batchNumber} — ${qty} units, lot ${lotNum}`, user)
    load_()
    setCompletingBatch(null)
    setActualQty('')
  }

  const inProgress = batches.filter(b => b.status === 'in_progress')
  const completed  = batches.filter(b => b.status === 'completed')

  return (
    <Shell title="Production Management" subtitle="Recipes · Batch Planning · Costing" onBack={onBack} user={user} accentColor="#7c3aed">

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid #334155', paddingBottom: '0' }}>
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} style={{
            padding: '10px 20px', border: 'none', borderBottom: `3px solid ${tab === i ? '#a78bfa' : 'transparent'}`,
            backgroundColor: 'transparent', color: tab === i ? '#a78bfa' : '#64748b',
            fontWeight: '700', fontSize: '14px', cursor: 'pointer', transition: 'color 0.1s',
          }}>{t}</button>
        ))}
      </div>

      {/* TAB 0: Batch Planning */}
      {tab === 0 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#e2e8f0' }}>Active Batches</h2>
            {btn('+ Start New Batch', () => {
              setBatchForm({ recipeId: recipes[0]?.id || '', scaleFactor: '1', notes: '' })
              setModal('new_batch')
            }, '#7c3aed')}
          </div>

          {inProgress.length === 0 ? (
            <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '40px', textAlign: 'center', color: '#475569' }}>
              No batches in progress. Start a new batch above.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px', marginBottom: '28px' }}>
              {inProgress.map(b => {
                const rec = recipe(b.recipeId)
                return (
                  <div key={b.id} style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px', borderLeft: '4px solid #f59e0b' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div>
                        <p style={{ margin: 0, fontWeight: '800', fontSize: '15px' }}>{b.batchNumber}</p>
                        <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>Started: {fmtDateTime(b.startTime)}</p>
                      </div>
                      <span style={{ backgroundColor: '#f59e0b22', color: '#fbbf24', border: '1px solid #f59e0b44', fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', height: 'fit-content' }}>In Progress</span>
                    </div>
                    <p style={{ margin: '0 0 4px', fontSize: '13px' }}>
                      Recipe: <strong style={{ color: '#a78bfa' }}>{rec?.name || 'Unknown'}</strong>
                    </p>
                    <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#94a3b8' }}>
                      Planned: <strong>{b.plannedQty}</strong> units &nbsp;|&nbsp; Scale: ×{b.scaleFactor}
                    </p>
                    <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#94a3b8' }}>
                      Est. Cost: <strong style={{ color: '#34d399' }}>{R(b.totalCost)}</strong>
                      &nbsp;(<span style={{ color: '#818cf8' }}>{R(b.totalCost / b.plannedQty)}/unit</span>)
                    </p>
                    {btn('✓ Mark Complete', () => { setCompletingBatch(b); setActualQty(String(b.plannedQty)) }, '#16a34a', true)}
                  </div>
                )
              })}
            </div>
          )}

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginTop: '10px' }}>
            {[
              { label: 'In Progress', value: inProgress.length, color: '#f59e0b' },
              { label: 'Completed Today', value: completed.filter(b => b.endTime?.startsWith(today())).length, color: '#34d399' },
              { label: 'Total Batches', value: batches.length, color: '#818cf8' },
              { label: 'Units Produced Today', value: completed.filter(b => b.endTime?.startsWith(today())).reduce((s, b) => s + b.actualQty, 0), color: '#a78bfa' },
            ].map(k => (
              <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
                <p style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: '800', color: k.color }}>{k.value}</p>
                <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: Recipes */}
      {tab === 1 && (
        <div>
          <h2 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '700', color: '#e2e8f0' }}>Recipe Library</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
            {recipes.map(rec => (
              <div key={rec.id} style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: '800', fontSize: '16px' }}>{rec.name}</p>
                    <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>Product: {productName(rec.productId)}</p>
                    <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>Base yield: {rec.baseQty} {rec.unit}</p>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {btn('Scale', () => { setSelRecipe(rec); setScaleFactor('1'); setModal('scale_recipe') }, '#7c3aed', true)}
                  </div>
                </div>
                <p style={{ margin: '0 0 10px', fontSize: '12px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Ingredients (base)</p>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', color: '#64748b', fontSize: '11px', paddingBottom: '6px', fontWeight: '600' }}>Ingredient</th>
                      <th style={{ textAlign: 'right', color: '#64748b', fontSize: '11px', paddingBottom: '6px', fontWeight: '600' }}>Qty</th>
                      <th style={{ textAlign: 'right', color: '#64748b', fontSize: '11px', paddingBottom: '6px', fontWeight: '600' }}>Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rec.ingredients.map((ing, i) => {
                      const rm = rawMats.find(r => r.id === ing.rawMaterialId)
                      return (
                        <tr key={i} style={{ borderTop: '1px solid #0f172a' }}>
                          <td style={{ padding: '7px 0', color: '#e2e8f0' }}>{rm?.name || ing.rawMaterialId}</td>
                          <td style={{ padding: '7px 0', textAlign: 'right', color: '#94a3b8' }}>{ing.qty} {ing.unit}</td>
                          <td style={{ padding: '7px 0', textAlign: 'right', color: '#34d399' }}>{R(rm ? rm.costPerUnit * ing.qty : 0)}</td>
                        </tr>
                      )
                    })}
                    <tr style={{ borderTop: '2px solid #334155' }}>
                      <td colSpan="2" style={{ padding: '8px 0', fontWeight: '700', color: '#94a3b8' }}>Total Cost (base)</td>
                      <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: '800', color: '#34d399' }}>
                        {R(rec.ingredients.reduce((s, ing) => {
                          const rm = rawMats.find(r => r.id === ing.rawMaterialId)
                          return s + (rm ? rm.costPerUnit * ing.qty : 0)
                        }, 0))}
                      </td>
                    </tr>
                  </tbody>
                </table>
                {rec.notes && <p style={{ margin: '12px 0 0', fontSize: '12px', color: '#64748b', fontStyle: 'italic' }}>{rec.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Batch History */}
      {tab === 2 && (
        <div>
          <h2 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '700', color: '#e2e8f0' }}>Batch History</h2>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '700px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Batch #', 'Recipe', 'Date', 'Scale', 'Planned', 'Actual', 'Cost/Unit', 'Status'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...batches].sort((a, b) => new Date(b.startTime) - new Date(a.startTime)).map(b => {
                  const rec = recipe(b.recipeId)
                  return (
                    <tr key={b.id} style={{ borderTop: '1px solid #0f172a' }}>
                      <td style={{ padding: '11px 14px', fontWeight: '700', color: '#e2e8f0', fontSize: '12px' }}>{b.batchNumber}</td>
                      <td style={{ padding: '11px 14px', color: '#a78bfa' }}>{rec?.name || '—'}</td>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(b.startTime)}</td>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>×{b.scaleFactor}</td>
                      <td style={{ padding: '11px 14px', color: '#e2e8f0' }}>{b.plannedQty}</td>
                      <td style={{ padding: '11px 14px', color: b.actualQty > 0 ? '#34d399' : '#475569' }}>{b.actualQty || '—'}</td>
                      <td style={{ padding: '11px 14px', color: '#818cf8' }}>{b.costPerUnit > 0 ? R(b.costPerUnit) : '—'}</td>
                      <td style={{ padding: '11px 14px' }}>
                        <span style={{ backgroundColor: b.status === 'completed' ? '#16a34a22' : b.status === 'in_progress' ? '#f59e0b22' : '#33415522', color: b.status === 'completed' ? '#4ade80' : b.status === 'in_progress' ? '#fbbf24' : '#94a3b8', border: '1px solid transparent', fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', textTransform: 'capitalize' }}>
                          {b.status.replace('_', ' ')}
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

      {/* MODAL: New Batch */}
      {modal === 'new_batch' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px' }}>Start New Batch</h3>
            {sel('Recipe', batchForm.recipeId, v => setBatchForm(f => ({ ...f, recipeId: v })),
              recipes.map(r => ({ value: r.id, label: r.name })))}
            {inp('Scale Factor (e.g. 2 = double batch)', batchForm.scaleFactor, v => setBatchForm(f => ({ ...f, scaleFactor: v })), 'number', '1')}
            {batchForm.recipeId && (() => {
              const rec = recipe(batchForm.recipeId)
              const factor = parseFloat(batchForm.scaleFactor) || 1
              if (!rec) return null
              return (
                <div style={{ backgroundColor: '#0f172a', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                  <p style={{ margin: '0 0 8px', fontSize: '12px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>Scaled Preview</p>
                  <p style={{ margin: '0 0 4px', fontSize: '14px' }}>Yield: <strong style={{ color: '#a78bfa' }}>{rec.baseQty * factor} {rec.unit}</strong></p>
                  <p style={{ margin: '0 0 8px', fontSize: '14px' }}>Est. Cost: <strong style={{ color: '#34d399' }}>{R(batchCost(rec, factor))}</strong>
                    <span style={{ color: '#64748b', fontSize: '12px' }}> ({R(batchCost(rec, factor) / (rec.baseQty * factor))}/unit)</span>
                  </p>
                  {scaledIngredients(rec, factor).map(ing => (
                    <p key={ing.rawMaterialId} style={{ margin: '2px 0', fontSize: '12px', color: '#64748b' }}>
                      • {rawName(ing.rawMaterialId)}: {ing.scaledQty} {ing.unit}
                    </p>
                  ))}
                </div>
              )
            })()}
            {inp('Notes (optional)', batchForm.notes, v => setBatchForm(f => ({ ...f, notes: v })))}
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              {btn('Cancel', () => setModal(null), '#0f172a')}
              {btn('▶ Start Batch', startBatch, '#7c3aed')}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Scale Recipe Preview */}
      {modal === 'scale_recipe' && selRecipe && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '18px' }}>Scale: {selRecipe.name}</h3>
            <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: '13px' }}>Base yield: {selRecipe.baseQty} {selRecipe.unit}</p>
            {inp('Scale Factor', scaleFactor, setScaleFactor, 'number', '1')}
            <div style={{ backgroundColor: '#0f172a', borderRadius: '10px', padding: '14px', marginBottom: '20px' }}>
              <p style={{ margin: '0 0 8px', fontSize: '14px', fontWeight: '700' }}>
                Yield: <span style={{ color: '#a78bfa' }}>{selRecipe.baseQty * (parseFloat(scaleFactor) || 1)} {selRecipe.unit}</span>
              </p>
              <table style={{ width: '100%', fontSize: '13px', borderCollapse: 'collapse' }}>
                <thead><tr>
                  <th style={{ textAlign: 'left', color: '#64748b', fontSize: '11px', paddingBottom: '6px', fontWeight: '600' }}>Ingredient</th>
                  <th style={{ textAlign: 'right', color: '#64748b', fontSize: '11px', paddingBottom: '6px', fontWeight: '600' }}>Qty</th>
                  <th style={{ textAlign: 'right', color: '#64748b', fontSize: '11px', paddingBottom: '6px', fontWeight: '600' }}>Cost</th>
                </tr></thead>
                <tbody>
                  {scaledIngredients(selRecipe, parseFloat(scaleFactor) || 1).map((ing, i) => {
                    const rm = rawMats.find(r => r.id === ing.rawMaterialId)
                    return (
                      <tr key={i} style={{ borderTop: '1px solid #1e293b' }}>
                        <td style={{ padding: '6px 0', color: '#e2e8f0' }}>{rm?.name || ing.rawMaterialId}</td>
                        <td style={{ padding: '6px 0', textAlign: 'right', color: '#94a3b8' }}>{ing.scaledQty} {ing.unit}</td>
                        <td style={{ padding: '6px 0', textAlign: 'right', color: '#34d399' }}>{R(rm ? rm.costPerUnit * ing.scaledQty : 0)}</td>
                      </tr>
                    )
                  })}
                  <tr style={{ borderTop: '2px solid #334155' }}>
                    <td colSpan="2" style={{ padding: '8px 0', fontWeight: '700', color: '#94a3b8' }}>Total Cost</td>
                    <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: '800', color: '#34d399' }}>
                      {R(batchCost(selRecipe, parseFloat(scaleFactor) || 1))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            {btn('Close', () => setModal(null), '#0f172a')}
          </div>
        </div>
      )}

      {/* MODAL: Complete Batch */}
      {completingBatch && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '440px', width: '100%' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '18px' }}>Complete Batch</h3>
            <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: '13px' }}>{completingBatch.batchNumber}</p>
            <p style={{ margin: '0 0 6px', fontSize: '13px', color: '#94a3b8' }}>Planned: <strong style={{ color: '#e2e8f0' }}>{completingBatch.plannedQty} units</strong></p>
            {inp('Actual Units Produced', actualQty, setActualQty, 'number', String(completingBatch.plannedQty))}
            <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#64748b' }}>
              This will deduct ingredients from raw material stock and create a finished goods lot.
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              {btn('Cancel', () => setCompletingBatch(null), '#0f172a')}
              {btn('✓ Confirm Complete', () => completeBatch(completingBatch), '#16a34a')}
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}
