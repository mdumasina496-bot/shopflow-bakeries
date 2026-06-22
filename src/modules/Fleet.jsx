import { useState, useEffect } from 'react'
import { load, save, KEYS, genId, R, fmtDate, today, addAudit, exportCSV } from '../data/storage.js'
import Shell from '../components/Shell.jsx'

const TABS = ['Fleet Overview', 'Maintenance Log', 'Fuel Log']
const STATUS_COLOR = { active: '#16a34a', maintenance: '#f59e0b', inactive: '#dc2626' }

export default function Fleet({ user, onBack }) {
  const [tab, setTab]             = useState(0)
  const [fleet, setFleet]         = useState([])
  const [maintenance, setMaint]   = useState([])
  const [fuel, setFuel]           = useState([])
  const [modal, setModal]         = useState(null)
  const [form, setForm]           = useState({})

  const load_ = () => {
    setFleet(load(KEYS.FLEET, []))
    setMaint(load(KEYS.MAINTENANCE, []))
    setFuel(load(KEYS.FUEL, []))
  }
  useEffect(load_, [])

  const truckLabel = (id) => fleet.find(t => t.id === id)?.plate || id

  const saveMaint = () => {
    const all = load(KEYS.MAINTENANCE, [])
    save(KEYS.MAINTENANCE, [{ id: genId(), truckId: form.truckId, date: form.date || today(), type: form.type, description: form.description, cost: +form.cost || 0, odometer: +form.odometer || 0, status: form.status || 'done' }, ...all])
    addAudit('Maintenance Log', `${truckLabel(form.truckId)} — ${form.type}`, user)
    load_(); setModal(null); setForm({})
  }

  const saveFuel = () => {
    const all = load(KEYS.FUEL, [])
    save(KEYS.FUEL, [{ id: genId(), truckId: form.truckId, date: form.date || today(), litres: +form.litres, costPerLitre: +form.costPerLitre, total: +form.litres * +form.costPerLitre, odometer: +form.odometer || 0, attendant: user.name }, ...all])
    addAudit('Fuel Log', `${truckLabel(form.truckId)} — ${form.litres}L`, user)
    load_(); setModal(null); setForm({})
  }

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

  const totalFuelCost = fuel.reduce((s, f) => s + f.total, 0)
  const totalMaintCost = maintenance.reduce((s, m) => s + m.cost, 0)

  return (
    <Shell title="Fleet Management" subtitle="13 Trucks · Maintenance · Fuel" onBack={onBack} user={user} accentColor="#0e7490">
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid #334155' }}>
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} style={{ padding: '10px 18px', border: 'none', borderBottom: `3px solid ${tab === i ? '#22d3ee' : 'transparent'}`, backgroundColor: 'transparent', color: tab === i ? '#22d3ee' : '#64748b', fontWeight: '700', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}>{t}</button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginBottom: '24px' }}>
        {[
          { label: 'Total Trucks',       value: fleet.length,                                     color: '#22d3ee' },
          { label: 'Active',             value: fleet.filter(t => t.status === 'active').length,   color: '#34d399' },
          { label: 'In Maintenance',     value: fleet.filter(t => t.status === 'maintenance').length, color: '#f59e0b' },
          { label: 'Total Fuel Cost',    value: R(totalFuelCost),                                  color: '#818cf8', big: true },
          { label: 'Total Maint. Cost',  value: R(totalMaintCost),                                 color: '#f87171', big: true },
        ].map(k => (
          <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 4px', fontSize: k.big ? '14px' : '22px', fontWeight: '800', color: k.color }}>{k.value}</p>
            <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
          </div>
        ))}
      </div>

      {/* FLEET OVERVIEW */}
      {tab === 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
          {fleet.map(tr => (
            <div key={tr.id} style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '18px', borderLeft: `4px solid ${STATUS_COLOR[tr.status] || '#334155'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <p style={{ margin: 0, fontWeight: '800', fontSize: '18px', color: '#22d3ee' }}>{tr.plate}</p>
                <span style={{ backgroundColor: (STATUS_COLOR[tr.status] || '#334155') + '22', color: STATUS_COLOR[tr.status] || '#94a3b8', border: `1px solid ${(STATUS_COLOR[tr.status] || '#334155')}44`, fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px', textTransform: 'capitalize' }}>{tr.status}</span>
              </div>
              <p style={{ margin: '0 0 2px', fontSize: '13px', color: '#e2e8f0' }}>{tr.make} · {tr.year}</p>
              <p style={{ margin: '0 0 2px', fontSize: '12px', color: '#64748b' }}>Driver: {tr.driver}</p>
              <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>Capacity: {tr.capacity} units</p>
              {maintenance.find(m => m.truckId === tr.id && m.status === 'pending') && (
                <div style={{ marginTop: '10px', backgroundColor: '#f59e0b1a', border: '1px solid #f59e0b44', borderRadius: '6px', padding: '6px 10px' }}>
                  <p style={{ margin: 0, fontSize: '12px', color: '#fbbf24' }}>⚠ Pending maintenance</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MAINTENANCE */}
      {tab === 1 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>Maintenance Log</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => exportCSV('maintenance.csv', ['Date', 'Truck', 'Type', 'Description', 'Cost', 'Odometer', 'Status'], maintenance.map(m => [m.date, truckLabel(m.truckId), m.type, m.description, m.cost, m.odometer, m.status]))}
                style={{ padding: '9px 16px', backgroundColor: '#065f46', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>↓ CSV</button>
              <button onClick={() => { setForm({ truckId: fleet[0]?.id || '', type: 'Service', status: 'done', date: today() }); setModal('maint') }}
                style={{ padding: '9px 16px', backgroundColor: '#0e7490', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>+ Add</button>
            </div>
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '650px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Date', 'Truck', 'Type', 'Description', 'Cost', 'Odometer', 'Status'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...maintenance].sort((a, b) => new Date(b.date) - new Date(a.date)).map(m => (
                  <tr key={m.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(m.date)}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#22d3ee' }}>{truckLabel(m.truckId)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0' }}>{m.type}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8', maxWidth: '200px' }}>{m.description}</td>
                    <td style={{ padding: '11px 14px', color: '#f87171', fontWeight: '600' }}>{R(m.cost)}</td>
                    <td style={{ padding: '11px 14px', color: '#64748b' }}>{m.odometer?.toLocaleString()} km</td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: m.status === 'pending' ? '#f59e0b22' : '#16a34a22', color: m.status === 'pending' ? '#fbbf24' : '#4ade80' }}>{m.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FUEL */}
      {tab === 2 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>Fuel Log</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => exportCSV('fuel_log.csv', ['Date', 'Truck', 'Litres', 'Cost/L', 'Total', 'Odometer'], fuel.map(f => [f.date, truckLabel(f.truckId), f.litres, f.costPerLitre, f.total, f.odometer]))}
                style={{ padding: '9px 16px', backgroundColor: '#065f46', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>↓ CSV</button>
              <button onClick={() => { setForm({ truckId: fleet[0]?.id || '', date: today(), costPerLitre: '22.50' }); setModal('fuel') }}
                style={{ padding: '9px 16px', backgroundColor: '#0e7490', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>+ Add</button>
            </div>
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '600px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Date', 'Truck', 'Litres', 'Cost/Litre', 'Total', 'Odometer'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...fuel].sort((a, b) => new Date(b.date) - new Date(a.date)).map(f => (
                  <tr key={f.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(f.date)}</td>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#22d3ee' }}>{truckLabel(f.truckId)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0' }}>{f.litres}L</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{R(f.costPerLitre)}</td>
                    <td style={{ padding: '11px 14px', color: '#f87171', fontWeight: '600' }}>{R(f.total)}</td>
                    <td style={{ padding: '11px 14px', color: '#64748b' }}>{f.odometer?.toLocaleString()} km</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modal === 'maint' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '460px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px' }}>Add Maintenance Log</h3>
            {selF('Truck', 'truckId', fleet.map(t => ({ value: t.id, label: `${t.plate} — ${t.driver}` })))}
            {inp('Date', 'date', 'date')}
            {selF('Type', 'type', ['Service', 'Repair', 'Tyres', 'Roadworthy', 'Inspection', 'Other'].map(t => ({ value: t, label: t })))}
            {inp('Description', 'description')}
            {inp('Cost (R)', 'cost', 'number')}
            {inp('Odometer (km)', 'odometer', 'number')}
            {selF('Status', 'status', [{ value: 'done', label: 'Done' }, { value: 'pending', label: 'Pending' }])}
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
              <button onClick={saveMaint} style={{ flex: 1, padding: '12px', backgroundColor: '#0e7490', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Save</button>
            </div>
          </div>
        </div>
      )}

      {modal === 'fuel' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '440px', width: '100%' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '18px' }}>Add Fuel Entry</h3>
            {selF('Truck', 'truckId', fleet.map(t => ({ value: t.id, label: `${t.plate} — ${t.driver}` })))}
            {inp('Date', 'date', 'date')}
            {inp('Litres', 'litres', 'number')}
            {inp('Cost per Litre (R)', 'costPerLitre', 'number')}
            {inp('Odometer (km)', 'odometer', 'number')}
            {form.litres && form.costPerLitre && (
              <p style={{ margin: '0 0 16px', color: '#34d399', fontWeight: '700' }}>Total: {R(+form.litres * +form.costPerLitre)}</p>
            )}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontWeight: '600' }}>Cancel</button>
              <button onClick={saveFuel} style={{ flex: 1, padding: '12px', backgroundColor: '#0e7490', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}
