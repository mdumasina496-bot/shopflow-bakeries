import { useState, useEffect } from 'react'
import Shell from '../../components/Shell.jsx'
import { KEYS, load, save, genId } from '../../data/storage.js'

export default function ShopSettings({ user, onBack }) {
  const [tills, setTills]     = useState([])
  const [outlets, setOutlets] = useState([])
  const [tab, setTab]         = useState('tills')
  const [modal, setModal]     = useState(null)
  const [form, setForm]       = useState({})
  const [saved, setSaved]     = useState(false)

  useEffect(() => {
    setTills(load(KEYS.TILLS, []))
    setOutlets(load(KEYS.OUTLETS, []))
  }, [])

  const flash = () => { setSaved(true); setTimeout(() => setSaved(false), 2000) }

  const saveTill = () => {
    if (!form.name?.trim()) { alert('Till name required'); return }
    const all = load(KEYS.TILLS, [])
    let updated
    if (modal === 'add-till') updated = [...all, { ...form, id: genId(), active: true }]
    else updated = all.map(t => t.id === form.id ? { ...form } : t)
    save(KEYS.TILLS, updated)
    setTills(updated)
    setModal(null)
    flash()
  }

  const toggleTill = (id) => {
    const all = load(KEYS.TILLS, [])
    const updated = all.map(t => t.id === id ? { ...t, active: !t.active } : t)
    save(KEYS.TILLS, updated)
    setTills(updated)
  }

  return (
    <Shell title="Shop Settings" subtitle="Tills & outlet configuration" onBack={onBack} accentColor="#0A6C6B"
      actions={saved && <span style={{ color: '#34d399', fontSize: '13px', fontWeight: '700' }}>✓ Saved</span>}>

      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', backgroundColor: '#1e293b', borderRadius: '10px', padding: '4px', width: 'fit-content' }}>
        {[['tills', 'Tills'], ['outlets', 'Outlets']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', backgroundColor: tab === id ? '#0A6C6B' : 'transparent', color: tab === id ? 'white' : '#64748b', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}>
            {label}
          </button>
        ))}
      </div>

      {modal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '400px', width: '100%' }}>
            <h3 style={{ margin: '0 0 20px' }}>{modal === 'add-till' ? 'Add Till' : 'Edit Till'}</h3>
            {[
              { label: 'Till Name *', field: 'name', type: 'text' },
              { label: 'Till Number', field: 'number', type: 'number' },
            ].map(f => (
              <div key={f.field} style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>{f.label}</label>
                <input type={f.type} value={form[f.field] || ''} onChange={e => setForm(x => ({ ...x, [f.field]: e.target.value }))}
                  style={{ width: '100%', padding: '10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} />
              </div>
            ))}
            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Outlet</label>
              <select value={form.outletId || ''} onChange={e => setForm(x => ({ ...x, outletId: e.target.value }))}
                style={{ width: '100%', padding: '10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box' }}>
                <option value="">No outlet</option>
                {outlets.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer' }}>Cancel</button>
              <button onClick={saveTill} style={{ flex: 1, padding: '12px', backgroundColor: '#0A6C6B', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Save</button>
            </div>
          </div>
        </div>
      )}

      {tab === 'tills' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <p style={{ color: '#64748b', fontSize: '13px', margin: 0 }}>{tills.length} tills configured</p>
            <button onClick={() => { setForm({ name: '', number: '', outletId: '', active: true }); setModal('add-till') }}
              style={{ padding: '8px 16px', backgroundColor: '#0A6C6B', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
              + Add Till
            </button>
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
            {tills.length === 0 ? (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '40px' }}>No tills configured.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Till Name', 'No.', 'Outlet', 'Status', 'Actions'].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
                <tbody>
                  {tills.map((t, i) => {
                    const outlet = outlets.find(o => o.id === t.outletId)
                    return (
                      <tr key={t.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none', opacity: t.active ? 1 : 0.5 }}>
                        <td style={{ padding: '11px 14px', fontWeight: '600' }}>{t.name}</td>
                        <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{t.number || '—'}</td>
                        <td style={{ padding: '11px 14px', color: '#64748b' }}>{outlet?.name || '—'}</td>
                        <td style={{ padding: '11px 14px' }}>
                          <span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', backgroundColor: t.active ? '#14532d33' : '#334155', color: t.active ? '#4ade80' : '#64748b' }}>
                            {t.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td style={{ padding: '11px 14px', display: 'flex', gap: '6px' }}>
                          <button onClick={() => { setForm({ ...t }); setModal('edit-till') }} style={{ padding: '4px 10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: '#94a3b8', cursor: 'pointer', fontSize: '11px' }}>Edit</button>
                          <button onClick={() => toggleTill(t.id)} style={{ padding: '4px 10px', backgroundColor: 'transparent', border: `1px solid ${t.active ? '#7f1d1d' : '#166534'}`, borderRadius: '6px', color: t.active ? '#fca5a5' : '#4ade80', cursor: 'pointer', fontSize: '11px' }}>
                            {t.active ? 'Disable' : 'Enable'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'outlets' && (
        <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead><tr style={{ backgroundColor: '#0f172a' }}>{['Outlet', 'Type', 'Address', 'Status'].map(h => <th key={h} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase' }}>{h}</th>)}</tr></thead>
            <tbody>
              {outlets.map((o, i) => (
                <tr key={o.id} style={{ borderTop: i > 0 ? '1px solid #0f172a' : 'none' }}>
                  <td style={{ padding: '11px 14px', fontWeight: '600' }}>{o.name}</td>
                  <td style={{ padding: '11px 14px' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', backgroundColor: o.type === 'bakery' ? '#7c3aed33' : '#0A6C6B33', color: o.type === 'bakery' ? '#c4b5fd' : '#34d399' }}>
                      {o.type}
                    </span>
                  </td>
                  <td style={{ padding: '11px 14px', color: '#64748b' }}>{o.address}</td>
                  <td style={{ padding: '11px 14px' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', backgroundColor: o.active ? '#14532d33' : '#334155', color: o.active ? '#4ade80' : '#64748b' }}>
                      {o.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Shell>
  )
}
