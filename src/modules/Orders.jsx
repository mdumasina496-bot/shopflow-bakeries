import { useState, useEffect } from 'react'
import { load, save, KEYS, genId, R, fmtDate, today, addAudit, exportCSV } from '../data/storage.js'
import Shell from '../components/Shell.jsx'

const TABS = ['Orders', 'Customers']
const STATUS_COLOR = { pending: '#f59e0b', confirmed: '#2563eb', dispatched: '#a78bfa', delivered: '#16a34a', cancelled: '#dc2626' }

export default function Orders({ user, onBack }) {
  const [tab, setTab]               = useState(0)
  const [orders, setOrders]         = useState([])
  const [customers, setCustomers]   = useState([])
  const [products, setProducts]     = useState([])
  const [modal, setModal]           = useState(null)
  const [form, setForm]             = useState({})
  const [orderItems, setOrderItems] = useState([])
  const [selCust, setSelCust]       = useState(null)

  const load_ = () => {
    setOrders(load(KEYS.ORDERS, []))
    setCustomers(load(KEYS.CUSTOMERS, []))
    setProducts(load(KEYS.PRODUCTS, []))
  }
  useEffect(load_, [])

  const custName   = (id) => customers.find(c => c.id === id)?.name || id
  const productName = (id) => products.find(p => p.id === id)?.name || id

  const saveOrder = () => {
    const all = load(KEYS.ORDERS, [])
    const total = orderItems.reduce((s, i) => s + i.qty * i.unitPrice, 0)
    const newOrder = {
      id: genId(),
      orderNumber: `ORD-${today().replace(/-/g,'').slice(2)}-${String(all.length + 1).padStart(4,'0')}`,
      date: today(), customerId: form.customerId, status: 'pending',
      items: orderItems, total, deliveryDate: form.deliveryDate || '', notes: form.notes || '',
    }
    save(KEYS.ORDERS, [newOrder, ...all])
    addAudit('Order Created', `${newOrder.orderNumber} — ${custName(form.customerId)} — ${R(total)}`, user)
    load_(); setModal(null); setForm({}); setOrderItems([])
  }

  const saveCustomer = () => {
    const all = load(KEYS.CUSTOMERS, [])
    const isEdit = !!form.id
    const updated = isEdit
      ? all.map(c => c.id === form.id ? { ...c, ...form } : c)
      : [{ id: genId(), ...form, balance: 0 }, ...all]
    save(KEYS.CUSTOMERS, updated)
    load_(); setModal(null); setForm({})
  }

  const updateStatus = (orderId, status) => {
    const all = load(KEYS.ORDERS, [])
    save(KEYS.ORDERS, all.map(o => o.id === orderId ? { ...o, status } : o))
    addAudit('Order Status', `${orderId} → ${status}`, user)
    load_()
  }

  const addItem = () => setOrderItems(i => [...i, { productId: products[0]?.id || '', qty: 10, unitPrice: products[0]?.price || 0 }])

  const inp = (label, field, type = 'text') => (
    <div style={{ marginBottom: '12px' }}>
      <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>{label}</label>
      <input type={type} value={form[field] || ''} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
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

  const custOrders = selCust ? orders.filter(o => o.customerId === selCust.id) : []

  return (
    <Shell title="Orders & Customers" subtitle="Wholesale Orders · Customer CRM · Order History" onBack={onBack} user={user} accentColor="#9333ea">
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid #334155' }}>
        {TABS.map((t, i) => (
          <button key={t} onClick={() => { setTab(i); setSelCust(null) }} style={{ padding: '10px 18px', border: 'none', borderBottom: `3px solid ${tab === i ? '#c084fc' : 'transparent'}`, backgroundColor: 'transparent', color: tab === i ? '#c084fc' : '#64748b', fontWeight: '700', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}>{t}</button>
        ))}
      </div>

      {/* ORDERS */}
      {tab === 0 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, auto)', gap: '10px' }}>
              {[
                { label: 'Total Orders', value: orders.length,                                    color: '#c084fc' },
                { label: 'Pending',      value: orders.filter(o => o.status === 'pending').length, color: '#fbbf24' },
                { label: 'Order Value',  value: R(orders.reduce((s, o) => s + o.total, 0)),        color: '#34d399' },
              ].map(k => (
                <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '12px 16px', textAlign: 'center' }}>
                  <p style={{ margin: '0 0 2px', fontSize: '18px', fontWeight: '800', color: k.color }}>{k.value}</p>
                  <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', alignSelf: 'center' }}>
              <button onClick={() => exportCSV('orders.csv', ['Order #', 'Date', 'Customer', 'Total', 'Status', 'Delivery'], orders.map(o => [o.orderNumber, o.date, custName(o.customerId), o.total, o.status, o.deliveryDate]))}
                style={{ padding: '9px 16px', backgroundColor: '#065f46', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>↓ CSV</button>
              <button onClick={() => { setForm({ customerId: customers[0]?.id || '' }); setOrderItems([]); setModal('order') }}
                style={{ padding: '9px 16px', backgroundColor: '#9333ea', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>+ New Order</button>
            </div>
          </div>

          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '700px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Order #', 'Date', 'Customer', 'Items', 'Total', 'Delivery', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...orders].sort((a, b) => new Date(b.date) - new Date(a.date)).map(o => (
                  <tr key={o.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#c084fc', fontSize: '12px' }}>{o.orderNumber}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(o.date)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0' }}>{custName(o.customerId)}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{o.items.length} line(s)</td>
                    <td style={{ padding: '11px 14px', color: '#34d399', fontWeight: '700' }}>{R(o.total)}</td>
                    <td style={{ padding: '11px 14px', color: '#64748b' }}>{fmtDate(o.deliveryDate)}</td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: (STATUS_COLOR[o.status] || '#334155') + '22', color: STATUS_COLOR[o.status] || '#94a3b8', textTransform: 'capitalize' }}>{o.status}</span>
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      <select value={o.status} onChange={e => updateStatus(o.id, e.target.value)}
                        style={{ padding: '5px 8px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', fontSize: '12px' }}>
                        {['pending', 'confirmed', 'dispatched', 'delivered', 'cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CUSTOMERS */}
      {tab === 1 && !selCust && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>Customer List</h2>
            <button onClick={() => { setForm({}); setModal('customer') }}
              style={{ padding: '9px 16px', backgroundColor: '#9333ea', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>+ Add Customer</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
            {customers.map(c => {
              const custOrderCount = orders.filter(o => o.customerId === c.id).length
              return (
                <div key={c.id} onClick={() => setSelCust(c)}
                  style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px', cursor: 'pointer', border: '1px solid #334155' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = '#9333ea'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = '#334155'}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <p style={{ margin: 0, fontWeight: '700', fontSize: '15px', color: '#e2e8f0' }}>{c.name}</p>
                    <span style={{ backgroundColor: '#9333ea22', color: '#c084fc', border: '1px solid #9333ea44', fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', textTransform: 'capitalize' }}>{c.type}</span>
                  </div>
                  <p style={{ margin: '0 0 4px', fontSize: '13px', color: '#64748b' }}>{c.contact}</p>
                  {c.email && <p style={{ margin: '0 0 10px', fontSize: '12px', color: '#475569' }}>{c.email}</p>}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <div>
                      <span style={{ color: '#64748b' }}>Orders: </span>
                      <span style={{ color: '#e2e8f0', fontWeight: '600' }}>{custOrderCount}</span>
                    </div>
                    <div>
                      <span style={{ color: '#64748b' }}>Balance: </span>
                      <span style={{ color: c.balance > 0 ? '#f87171' : '#34d399', fontWeight: '600' }}>{R(c.balance)}</span>
                    </div>
                    <div>
                      <span style={{ color: '#64748b' }}>Limit: </span>
                      <span style={{ color: '#818cf8', fontWeight: '600' }}>{R(c.creditLimit)}</span>
                    </div>
                  </div>
                  <button onClick={e => { e.stopPropagation(); setForm({ ...c }); setModal('customer') }}
                    style={{ marginTop: '12px', padding: '6px 14px', backgroundColor: 'transparent', border: '1px solid #334155', borderRadius: '6px', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}>Edit</button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Customer detail / order history */}
      {tab === 1 && selCust && (
        <div>
          <button onClick={() => setSelCust(null)} style={{ marginBottom: '16px', padding: '8px 16px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>← All Customers</button>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '700' }}>{selCust.name}</h2>
              <span style={{ backgroundColor: '#9333ea22', color: '#c084fc', border: '1px solid #9333ea44', fontSize: '12px', fontWeight: '600', padding: '3px 10px', borderRadius: '20px', textTransform: 'capitalize' }}>{selCust.type}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
              {[
                { label: 'Contact',       value: selCust.contact },
                { label: 'Email',         value: selCust.email || '—' },
                { label: 'Credit Limit',  value: R(selCust.creditLimit), color: '#818cf8' },
                { label: 'Balance Owed',  value: R(selCust.balance), color: selCust.balance > 0 ? '#f87171' : '#34d399' },
              ].map(k => (
                <div key={k.label} style={{ backgroundColor: '#0f172a', borderRadius: '8px', padding: '10px 14px' }}>
                  <p style={{ margin: '0 0 2px', fontSize: '10px', color: '#64748b', textTransform: 'uppercase' }}>{k.label}</p>
                  <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: k.color || '#e2e8f0' }}>{k.value}</p>
                </div>
              ))}
            </div>
          </div>
          <h3 style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Order History ({custOrders.length})</h3>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '500px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Order #', 'Date', 'Items', 'Total', 'Status'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {custOrders.map(o => (
                  <tr key={o.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '10px 14px', fontWeight: '700', color: '#c084fc', fontSize: '12px' }}>{o.orderNumber}</td>
                    <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{fmtDate(o.date)}</td>
                    <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{o.items.map(i => `${productName(i.productId)} ×${i.qty}`).join(', ')}</td>
                    <td style={{ padding: '10px 14px', color: '#34d399', fontWeight: '700' }}>{R(o.total)}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: (STATUS_COLOR[o.status] || '#334155') + '22', color: STATUS_COLOR[o.status] || '#94a3b8', textTransform: 'capitalize' }}>{o.status}</span>
                    </td>
                  </tr>
                ))}
                {custOrders.length === 0 && <tr><td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: '#475569' }}>No orders for this customer.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: New Order */}
      {modal === 'order' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '540px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px' }}>New Wholesale Order</h3>
            {selF('Customer', 'customerId', customers.map(c => ({ value: c.id, label: c.name })))}
            {inp('Delivery Date', 'deliveryDate', 'date')}

            <div style={{ marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label style={{ fontSize: '12px', color: '#94a3b8' }}>Order Lines</label>
                <button onClick={addItem} style={{ padding: '5px 12px', backgroundColor: '#9333ea', border: 'none', borderRadius: '6px', color: 'white', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>+ Add</button>
              </div>
              {orderItems.map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <select value={item.productId} onChange={e => {
                    const p = products.find(p => p.id === e.target.value)
                    setOrderItems(oi => oi.map((it, j) => j === i ? { ...it, productId: e.target.value, unitPrice: p?.price || 0 } : it))
                  }} style={{ flex: 2, padding: '8px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', fontSize: '13px' }}>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <input type="number" value={item.qty} onChange={e => setOrderItems(oi => oi.map((it, j) => j === i ? { ...it, qty: +e.target.value } : it))} placeholder="Qty"
                    style={{ flex: 1, padding: '8px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', fontSize: '13px' }} />
                  <input type="number" value={item.unitPrice} onChange={e => setOrderItems(oi => oi.map((it, j) => j === i ? { ...it, unitPrice: +e.target.value } : it))} placeholder="Price"
                    style={{ flex: 1, padding: '8px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', fontSize: '13px' }} />
                  <button onClick={() => setOrderItems(oi => oi.filter((_, j) => j !== i))}
                    style={{ padding: '8px', backgroundColor: '#dc2626', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer', fontWeight: '700' }}>✕</button>
                </div>
              ))}
              {orderItems.length > 0 && (
                <p style={{ margin: '8px 0 0', textAlign: 'right', color: '#34d399', fontWeight: '700' }}>
                  Total: {R(orderItems.reduce((s, i) => s + i.qty * i.unitPrice, 0))}
                </p>
              )}
            </div>
            {inp('Notes', 'notes')}
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
              <button onClick={saveOrder} style={{ flex: 1, padding: '12px', backgroundColor: '#9333ea', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Create Order</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Add/Edit Customer */}
      {modal === 'customer' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '460px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px' }}>{form.id ? 'Edit Customer' : 'New Customer'}</h3>
            {inp('Company Name', 'name')}
            {inp('Contact Number', 'contact')}
            {inp('Email', 'email', 'email')}
            {selF('Type', 'type', [{ value: 'wholesale', label: 'Wholesale' }, { value: 'retail', label: 'Retail' }])}
            {inp('Credit Limit (R)', 'creditLimit', 'number')}
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
              <button onClick={saveCustomer} style={{ flex: 1, padding: '12px', backgroundColor: '#9333ea', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}
