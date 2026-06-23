import { useState, useEffect } from 'react'
import Shell from '../../components/Shell.jsx'
import { load, save, KEYS, genId, R, today, nowISO, addAudit } from '../../data/storage.js'

function PaymentModal({ total, onComplete, onCancel }) {
  const [method, setMethod] = useState('cash')
  const [tendered, setTendered] = useState('')

  const cashNum = parseFloat(tendered) || 0
  const shortfall = total - cashNum
  const canComplete = method !== 'cash' || cashNum >= total

  const handleComplete = () => {
    if (!canComplete) return
    onComplete({ paymentMethod: method, tendered: method === 'cash' ? cashNum : total, change: method === 'cash' ? cashNum - total : 0 })
  }

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 150, padding: '20px' }}>
      <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '380px', width: '100%' }}>
        <h3 style={{ margin: '0 0 6px' }}>Payment</h3>
        <p style={{ margin: '0 0 20px', color: '#34d399', fontSize: '26px', fontWeight: '900' }}>{R(total)}</p>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
          {['cash', 'card', 'eft'].map(m => (
            <button key={m} onClick={() => { setMethod(m); setTendered('') }}
              style={{ flex: 1, padding: '11px', borderRadius: '8px', border: '2px solid', borderColor: method === m ? '#0A6C6B' : '#334155', backgroundColor: method === m ? 'rgba(10,108,107,0.15)' : '#0f172a', color: method === m ? '#34d399' : '#94a3b8', fontWeight: '700', cursor: 'pointer', textTransform: 'uppercase', fontSize: '12px' }}>
              {m === 'cash' ? '💵 Cash' : m === 'card' ? '💳 Card' : '🏦 EFT'}
            </button>
          ))}
        </div>

        {method === 'cash' && (
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Cash Tendered (R)</label>
            <input type="number" value={tendered} onChange={e => setTendered(e.target.value)} placeholder="0.00" autoFocus
              onKeyDown={e => e.key === 'Enter' && handleComplete()}
              style={{ width: '100%', padding: '14px', backgroundColor: '#0f172a', border: `2px solid ${tendered && cashNum < total ? '#dc2626' : '#334155'}`, borderRadius: '8px', color: 'white', fontSize: '22px', fontWeight: '700', boxSizing: 'border-box', outline: 'none' }} />
            {tendered && cashNum >= total && (
              <p style={{ color: '#fbbf24', fontWeight: '700', margin: '8px 0 0', fontSize: '18px' }}>Change: {R(cashNum - total)}</p>
            )}
            {tendered && cashNum < total && (
              <div style={{ backgroundColor: '#7f1d1d33', border: '1px solid #dc2626', borderRadius: '8px', padding: '10px 14px', marginTop: '8px' }}>
                <p style={{ color: '#dc2626', fontWeight: '800', margin: 0, fontSize: '15px' }}>⚠ Outstanding: {R(shortfall)}</p>
                <p style={{ color: '#fca5a5', margin: '4px 0 0', fontSize: '12px' }}>Amount is less than invoice — cannot proceed</p>
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
          <button onClick={onCancel} style={{ flex: 1, padding: '13px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer' }}>Cancel</button>
          <button onClick={handleComplete} disabled={!canComplete}
            style={{ flex: 1, padding: '13px', backgroundColor: canComplete ? '#16a34a' : '#334155', border: 'none', borderRadius: '8px', color: canComplete ? 'white' : '#64748b', fontWeight: '800', cursor: canComplete ? 'pointer' : 'not-allowed', fontSize: '14px' }}>
            {canComplete ? 'Complete Sale' : `Need ${R(shortfall)}`}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function ShopOrders({ user, onBack }) {
  const [products, setProducts]       = useState([])
  const [cart, setCart]               = useState([])
  const [search, setSearch]           = useState('')
  const [sales, setSales]             = useState([])
  const [showPayment, setShowPayment] = useState(false)
  const [receipt, setReceipt]         = useState(null)
  const [outlets, setOutlets]         = useState([])
  const [outletId, setOutletId]       = useState(user.outletId || '')
  const [assignment, setAssignment]   = useState(null)

  const load_ = () => {
    setProducts(load(KEYS.PRODUCTS, []).filter(p => p.active))
    setSales(load(KEYS.SALES, []))
    setOutlets(load(KEYS.OUTLETS, []).filter(o => o.active))
    const oid = user.outletId || outletId
    const todayAssignments = load(KEYS.ASSIGNMENTS, [])
    const myAssignment = todayAssignments.find(a =>
      a.cashierId === user.id && a.date === today() && a.status === 'open'
    )
    setAssignment(myAssignment || null)
  }
  useEffect(load_, [])

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  )

  const addToCart = (product, variant) => {
    const unitPrice = variant ? variant.price : product.price
    const key = `${product.id}_${variant?.name || 'default'}`
    setCart(c => {
      const existing = c.find(i => i.key === key)
      if (existing) return c.map(i => i.key === key ? { ...i, qty: i.qty + 1 } : i)
      return [...c, { key, productId: product.id, name: product.name, variant: variant?.name || '', unitPrice, qty: 1 }]
    })
  }

  const changeQty = (key, delta) =>
    setCart(c => c.map(i => i.key === key ? { ...i, qty: Math.max(0, i.qty + delta) } : i).filter(i => i.qty > 0))

  const total = cart.reduce((s, i) => s + i.unitPrice * i.qty, 0)

  const processPayment = ({ paymentMethod, tendered, change }) => {
    if (cart.length === 0) return
    const oid = user.outletId || outletId || 'o1'
    const allSales = load(KEYS.SALES, [])
    const newSales = cart.map(item => ({
      id: genId(), date: today(), outletId: oid,
      productId: item.productId, variant: item.variant, qty: item.qty,
      unitPrice: item.unitPrice, total: item.unitPrice * item.qty,
      cashier: user.name, cashierId: user.id,
      tillId: assignment?.tillId || null, tillName: assignment?.tillName || null,
      paymentMethod,
    }))
    save(KEYS.SALES, [...allSales, ...newSales])
    addAudit('Sale', `${cart.length} item(s) — ${R(total)} — ${paymentMethod}`, user)
    setReceipt({ items: cart, total, paymentMethod, tendered, change, time: new Date().toLocaleTimeString('en-ZA') })
    setCart([])
    setShowPayment(false)
    load_()
  }

  const todaySales   = sales.filter(s => s.date === today() && s.cashierId === user.id)
  const todayRevenue = todaySales.reduce((s, x) => s + x.total, 0)
  const currentOutlet = outlets.find(o => o.id === (user.outletId || outletId))

  if (receipt) return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '32px', maxWidth: '380px', width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: '40px', marginBottom: '16px' }}>✓</div>
        <h2 style={{ margin: '0 0 4px', color: '#34d399' }}>Sale Complete</h2>
        <p style={{ margin: '0 0 24px', color: '#64748b', fontSize: '13px' }}>{receipt.time}</p>
        {receipt.items.map((i, idx) => (
          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', padding: '6px 0', borderBottom: '1px solid #334155' }}>
            <span style={{ color: '#e2e8f0' }}>{i.name}{i.variant && ` (${i.variant})`} ×{i.qty}</span>
            <span style={{ color: '#94a3b8' }}>{R(i.unitPrice * i.qty)}</span>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0 0', fontWeight: '800', fontSize: '18px' }}>
          <span>TOTAL</span><span style={{ color: '#34d399' }}>{R(receipt.total)}</span>
        </div>
        {receipt.paymentMethod === 'cash' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#94a3b8', padding: '4px 0' }}>
              <span>Tendered</span><span>{R(receipt.tendered)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: '700', color: '#fbbf24', padding: '4px 0' }}>
              <span>Change</span><span>{R(receipt.change)}</span>
            </div>
          </>
        )}
        <button onClick={() => setReceipt(null)} style={{ marginTop: '24px', width: '100%', padding: '14px', backgroundColor: '#0A6C6B', border: 'none', borderRadius: '10px', color: 'white', fontWeight: '700', fontSize: '15px', cursor: 'pointer' }}>
          New Sale
        </button>
      </div>
    </div>
  )

  return (
    <Shell title="Shop Orders" subtitle={currentOutlet ? currentOutlet.name : 'Retail Checkout'} onBack={onBack} user={user} accentColor="#0A6C6B">
      {showPayment && <PaymentModal total={total} onComplete={processPayment} onCancel={() => setShowPayment(false)} />}

      {/* Outlet selector for owner */}
      {!user.outletId && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '12px 16px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap' }}>Shop:</span>
          <select value={outletId} onChange={e => setOutletId(e.target.value)}
            style={{ flex: 1, padding: '9px 12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', outline: 'none' }}>
            <option value="">Select outlet...</option>
            {outlets.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
      )}

      {/* Till/assignment info */}
      {assignment && (
        <div style={{ backgroundColor: '#0A6C6B22', border: '1px solid #0A6C6B', borderRadius: '8px', padding: '8px 14px', marginBottom: '14px', display: 'flex', gap: '16px', fontSize: '13px' }}>
          <span style={{ color: '#99f6e4' }}>🖥 {assignment.tillName}</span>
          <span style={{ color: '#99f6e4' }}>💰 Float: {R(assignment.float)}</span>
          <span style={{ color: '#34d399', fontWeight: '700' }}>Today: {R(todayRevenue)}</span>
        </div>
      )}

      {/* Stats strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '16px' }}>
        {[
          { label: 'Revenue Today', value: R(todayRevenue), color: '#34d399', big: true },
          { label: 'Transactions',  value: todaySales.length, color: '#60a5fa' },
          { label: 'Units Sold',    value: todaySales.reduce((s, x) => s + x.qty, 0), color: '#a78bfa' },
          { label: 'In Cart',       value: cart.reduce((s, i) => s + i.qty, 0), color: '#fbbf24' },
        ].map(k => (
          <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 4px', fontSize: k.big ? '14px' : '20px', fontWeight: '800', color: k.color }}>{k.value}</p>
            <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '16px' }}>
        {/* Product grid */}
        <div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..."
            style={{ width: '100%', padding: '11px 16px', marginBottom: '14px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '10px', color: 'white', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))', gap: '10px' }}>
            {filtered.map(p => (
              <div key={p.id} style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '14px' }}>
                <p style={{ margin: '0 0 3px', fontWeight: '700', fontSize: '13px', color: '#e2e8f0' }}>{p.name}</p>
                <p style={{ margin: '0 0 10px', fontSize: '11px', color: '#64748b' }}>{p.sku} · {p.category}</p>
                {p.variants && p.variants.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    {p.variants.map(v => (
                      <button key={v.name} onClick={() => addToCart(p, v)}
                        style={{ padding: '7px 10px', backgroundColor: '#0A6C6B', border: 'none', borderRadius: '7px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between' }}>
                        <span>{v.name}</span><span>{R(v.price)}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <button onClick={() => addToCart(p, null)}
                    style={{ width: '100%', padding: '9px', backgroundColor: '#0A6C6B', border: 'none', borderRadius: '7px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
                    {R(p.price)} — Add
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Cart */}
        <div style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '18px', display: 'flex', flexDirection: 'column', height: 'fit-content', position: 'sticky', top: '70px' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: '700' }}>Current Sale</h3>
          {cart.length === 0 ? (
            <p style={{ color: '#475569', fontSize: '13px', textAlign: 'center', padding: '20px 0' }}>No items added.</p>
          ) : (
            <div style={{ flex: 1, overflowY: 'auto', maxHeight: '300px' }}>
              {cart.map(item => (
                <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid #334155' }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#e2e8f0' }}>{item.name}{item.variant && ` (${item.variant})`}</p>
                    <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{R(item.unitPrice)} each</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button onClick={() => changeQty(item.key, -1)} style={{ width: '26px', height: '26px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '5px', color: 'white', cursor: 'pointer', fontWeight: '700' }}>−</button>
                    <span style={{ fontSize: '14px', fontWeight: '700', minWidth: '22px', textAlign: 'center' }}>{item.qty}</span>
                    <button onClick={() => changeQty(item.key, 1)} style={{ width: '26px', height: '26px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '5px', color: 'white', cursor: 'pointer', fontWeight: '700' }}>+</button>
                  </div>
                  <span style={{ marginLeft: '10px', fontWeight: '700', color: '#34d399', minWidth: '58px', textAlign: 'right' }}>{R(item.unitPrice * item.qty)}</span>
                </div>
              ))}
            </div>
          )}

          <div style={{ borderTop: '2px solid #334155', paddingTop: '12px', marginTop: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontWeight: '800', fontSize: '17px' }}>TOTAL</span>
              <span style={{ fontWeight: '800', fontSize: '21px', color: '#34d399' }}>{R(total)}</span>
            </div>
            <button onClick={() => cart.length > 0 && setShowPayment(true)} disabled={cart.length === 0}
              style={{ width: '100%', padding: '13px', backgroundColor: cart.length > 0 ? '#16a34a' : '#334155', border: 'none', borderRadius: '10px', color: 'white', fontWeight: '800', fontSize: '14px', cursor: cart.length > 0 ? 'pointer' : 'default', marginBottom: '7px' }}>
              CHARGE {R(total)}
            </button>
            {cart.length > 0 && (
              <button onClick={() => setCart([])} style={{ width: '100%', padding: '9px', backgroundColor: 'transparent', border: '1px solid #334155', borderRadius: '8px', color: '#64748b', cursor: 'pointer', fontSize: '12px' }}>
                Clear Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </Shell>
  )
}
