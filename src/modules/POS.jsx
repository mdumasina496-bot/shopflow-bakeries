import { useState, useEffect } from 'react'
import { load, save, KEYS, genId, R, today, nowISO, addAudit } from '../data/storage.js'
import Shell from '../components/Shell.jsx'

export default function POS({ user, onBack }) {
  const [products, setProducts] = useState([])
  const [cart, setCart]         = useState([])
  const [payment, setPayment]   = useState('cash')
  const [tendered, setTendered] = useState('')
  const [receipt, setReceipt]   = useState(null)
  const [search, setSearch]     = useState('')
  const [sales, setSales]       = useState([])

  const load_ = () => {
    setProducts(load(KEYS.PRODUCTS, []).filter(p => p.active))
    setSales(load(KEYS.SALES, []))
  }
  useEffect(load_, [])

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()))

  const addToCart = (product, variant) => {
    const unitPrice = variant ? variant.price : product.price
    const key = `${product.id}_${variant?.name || 'default'}`
    setCart(c => {
      const existing = c.find(i => i.key === key)
      if (existing) return c.map(i => i.key === key ? { ...i, qty: i.qty + 1 } : i)
      return [...c, { key, productId: product.id, name: product.name, variant: variant?.name || '', unitPrice, qty: 1 }]
    })
  }

  const changeQty = (key, delta) => setCart(c => c.map(i => i.key === key ? { ...i, qty: Math.max(0, i.qty + delta) } : i).filter(i => i.qty > 0))

  const total   = cart.reduce((s, i) => s + i.unitPrice * i.qty, 0)
  const change_ = parseFloat(tendered) - total

  const processPayment = () => {
    if (cart.length === 0) return
    const allSales = load(KEYS.SALES, [])
    const newSales = cart.map(item => ({
      id: genId(), date: today(), outletId: user.outletId || 'o1',
      productId: item.productId, variant: item.variant, qty: item.qty,
      unitPrice: item.unitPrice, total: item.unitPrice * item.qty,
      cashier: user.name, paymentMethod: payment,
    }))
    save(KEYS.SALES, [...allSales, ...newSales])
    addAudit('Sale', `${cart.length} item(s) — ${R(total)} — ${payment}`, user)
    setReceipt({ items: cart, total, payment, tendered: parseFloat(tendered) || total, change: Math.max(0, change_), time: new Date().toLocaleTimeString('en-ZA') })
    setCart([])
    setTendered('')
    load_()
  }

  const todaySales   = sales.filter(s => s.date === today())
  const todayRevenue = todaySales.reduce((s, sale) => s + sale.total, 0)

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
          <span>TOTAL</span>
          <span style={{ color: '#34d399' }}>{R(receipt.total)}</span>
        </div>
        {receipt.payment === 'cash' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: '#94a3b8', padding: '4px 0' }}>
              <span>Tendered</span><span>{R(receipt.tendered)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: '700', color: '#fbbf24', padding: '4px 0' }}>
              <span>Change</span><span>{R(receipt.change)}</span>
            </div>
          </>
        )}
        <button onClick={() => setReceipt(null)} style={{ marginTop: '24px', width: '100%', padding: '14px', backgroundColor: '#2563eb', border: 'none', borderRadius: '10px', color: 'white', fontWeight: '700', fontSize: '15px', cursor: 'pointer' }}>
          New Sale
        </button>
      </div>
    </div>
  )

  return (
    <Shell title="Point of Sale" subtitle="Retail Checkout" onBack={onBack} user={user} accentColor="#0A6C6B">
      {/* Stats strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '20px' }}>
        {[
          { label: 'Revenue Today', value: R(todayRevenue), color: '#34d399', big: true },
          { label: 'Transactions',  value: new Set(todaySales.map(s => s.id)).size, color: '#60a5fa' },
          { label: 'Units Sold',    value: todaySales.reduce((s, sale) => s + sale.qty, 0), color: '#a78bfa' },
          { label: 'In Cart',       value: cart.reduce((s, i) => s + i.qty, 0), color: '#fbbf24' },
        ].map(k => (
          <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 4px', fontSize: k.big ? '15px' : '22px', fontWeight: '800', color: k.color }}>{k.value}</p>
            <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '20px' }}>
        {/* Left: Product grid */}
        <div>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..."
            style={{ width: '100%', padding: '12px 16px', marginBottom: '16px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '10px', color: 'white', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '10px' }}>
            {filtered.map(p => (
              <div key={p.id} style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '16px', cursor: 'pointer' }}>
                <p style={{ margin: '0 0 4px', fontWeight: '700', fontSize: '14px', color: '#e2e8f0' }}>{p.name}</p>
                <p style={{ margin: '0 0 12px', fontSize: '11px', color: '#64748b' }}>{p.sku} · {p.category}</p>
                {p.variants && p.variants.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {p.variants.map(v => (
                      <button key={v.name} onClick={() => addToCart(p, v)}
                        style={{ padding: '8px', backgroundColor: '#0A6C6B', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between' }}>
                        <span>{v.name}</span><span>{R(v.price)}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <button onClick={() => addToCart(p, null)}
                    style={{ width: '100%', padding: '10px', backgroundColor: '#0A6C6B', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
                    {R(p.price)} — Add
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right: Cart */}
        <div style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px', display: 'flex', flexDirection: 'column', height: 'fit-content', position: 'sticky', top: '80px' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '16px', fontWeight: '700' }}>Current Sale</h3>
          {cart.length === 0 ? (
            <p style={{ color: '#475569', fontSize: '13px', textAlign: 'center', padding: '20px 0' }}>No items added yet.</p>
          ) : (
            <div style={{ flex: 1, overflowY: 'auto', maxHeight: '300px' }}>
              {cart.map(item => (
                <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #334155' }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#e2e8f0' }}>{item.name}{item.variant && ` (${item.variant})`}</p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>{R(item.unitPrice)} each</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button onClick={() => changeQty(item.key, -1)} style={{ width: '28px', height: '28px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', cursor: 'pointer', fontWeight: '700' }}>−</button>
                    <span style={{ fontSize: '15px', fontWeight: '700', minWidth: '24px', textAlign: 'center' }}>{item.qty}</span>
                    <button onClick={() => changeQty(item.key, 1)} style={{ width: '28px', height: '28px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', cursor: 'pointer', fontWeight: '700' }}>+</button>
                  </div>
                  <span style={{ marginLeft: '12px', fontWeight: '700', color: '#34d399', minWidth: '60px', textAlign: 'right' }}>{R(item.unitPrice * item.qty)}</span>
                </div>
              ))}
            </div>
          )}

          {/* Total */}
          <div style={{ borderTop: '2px solid #334155', paddingTop: '14px', marginTop: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
              <span style={{ fontWeight: '800', fontSize: '18px' }}>TOTAL</span>
              <span style={{ fontWeight: '800', fontSize: '22px', color: '#34d399' }}>{R(total)}</span>
            </div>

            {/* Payment method */}
            <div style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}>
              {['cash', 'card', 'eft'].map(m => (
                <button key={m} onClick={() => setPayment(m)}
                  style={{ flex: 1, padding: '8px', border: 'none', borderRadius: '8px', backgroundColor: payment === m ? '#2563eb' : '#0f172a', color: payment === m ? 'white' : '#64748b', fontWeight: '700', fontSize: '12px', cursor: 'pointer', textTransform: 'uppercase' }}>
                  {m}
                </button>
              ))}
            </div>

            {payment === 'cash' && (
              <input type="number" value={tendered} onChange={e => setTendered(e.target.value)} placeholder="Cash tendered"
                style={{ width: '100%', padding: '10px', marginBottom: '8px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '15px', boxSizing: 'border-box' }} />
            )}
            {payment === 'cash' && tendered && parseFloat(tendered) >= total && (
              <p style={{ margin: '0 0 12px', color: '#fbbf24', fontWeight: '700', fontSize: '14px', textAlign: 'center' }}>
                Change: {R(parseFloat(tendered) - total)}
              </p>
            )}

            <button onClick={processPayment} disabled={cart.length === 0}
              style={{ width: '100%', padding: '14px', backgroundColor: cart.length > 0 ? '#16a34a' : '#334155', border: 'none', borderRadius: '10px', color: 'white', fontWeight: '800', fontSize: '15px', cursor: cart.length > 0 ? 'pointer' : 'default' }}>
              CHARGE {R(total)}
            </button>

            {cart.length > 0 && (
              <button onClick={() => setCart([])} style={{ width: '100%', marginTop: '8px', padding: '10px', backgroundColor: 'transparent', border: '1px solid #334155', borderRadius: '8px', color: '#64748b', cursor: 'pointer', fontSize: '13px' }}>
                Clear Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </Shell>
  )
}
