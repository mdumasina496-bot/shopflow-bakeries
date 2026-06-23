import { useState, useEffect } from 'react'
import Shell from '../../components/Shell.jsx'
import { KEYS, load, save, genId } from '../../data/storage.js'

export default function Shifts({ user, onBack }) {
  const [shifts, setShifts]   = useState([])
  const [modal, setModal]     = useState(null)
  const [form, setForm]       = useState({ name: '', startTime: '', endTime: '' })

  useEffect(() => { setShifts(load(KEYS.SHIFTS, [])) }, [])

  const openAdd = () => { setForm({ name: '', startTime: '', endTime: '', active: true }); setModal('add') }
  const openEdit = (s) => { setForm({ ...s }); setModal('edit') }

  const save_ = () => {
    if (!form.name?.trim() || !form.startTime || !form.endTime) { alert('Name, start time and end time are required'); return }
    const all = load(KEYS.SHIFTS, [])
    let updated
    if (modal === 'add') updated = [...all, { ...form, id: genId() }]
    else updated = all.map(s => s.id === form.id ? { ...form } : s)
    save(KEYS.SHIFTS, updated)
    setShifts(updated)
    setModal(null)
  }

  const toggle = (id) => {
    const all = load(KEYS.SHIFTS, [])
    const updated = all.map(s => s.id === id ? { ...s, active: !s.active } : s)
    save(KEYS.SHIFTS, updated)
    setShifts(updated)
  }

  return (
    <Shell title="Shifts" subtitle="Manage work shifts" onBack={onBack} accentColor="#0A6C6B"
      actions={<button onClick={openAdd} style={{ padding: '8px 16px', backgroundColor: '#7c3aed', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>+ Add Shift</button>}>

      {modal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '400px', width: '100%' }}>
            <h3 style={{ margin: '0 0 20px' }}>{modal === 'add' ? 'Add Shift' : 'Edit Shift'}</h3>
            {[
              { label: 'Shift Name *', field: 'name', type: 'text', placeholder: 'e.g. Morning' },
              { label: 'Start Time *', field: 'startTime', type: 'time' },
              { label: 'End Time *', field: 'endTime', type: 'time' },
            ].map(f => (
              <div key={f.field} style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>{f.label}</label>
                <input type={f.type} placeholder={f.placeholder || ''} value={form[f.field] || ''} onChange={e => setForm(x => ({ ...x, [f.field]: e.target.value }))}
                  style={{ width: '100%', padding: '10px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} />
              </div>
            ))}
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: '12px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer' }}>Cancel</button>
              <button onClick={save_} style={{ flex: 1, padding: '12px', backgroundColor: '#7c3aed', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Save</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px' }}>
        {shifts.length === 0 && (
          <p style={{ color: '#64748b', gridColumn: '1/-1' }}>No shifts configured. Add your first shift.</p>
        )}
        {shifts.map(s => (
          <div key={s.id} style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '18px', opacity: s.active ? 1 : 0.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
              <div>
                <p style={{ margin: 0, fontWeight: '700', fontSize: '16px' }}>{s.name}</p>
                <p style={{ margin: '3px 0 0', color: '#94a3b8', fontSize: '13px' }}>{s.startTime} – {s.endTime}</p>
              </div>
              <span style={{ padding: '3px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', backgroundColor: s.active ? '#14532d33' : '#334155', color: s.active ? '#4ade80' : '#64748b' }}>
                {s.active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => openEdit(s)} style={{ flex: 1, padding: '8px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '7px', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}>Edit</button>
              <button onClick={() => toggle(s.id)} style={{ flex: 1, padding: '8px', backgroundColor: s.active ? '#7f1d1d33' : '#14532d33', border: `1px solid ${s.active ? '#7f1d1d' : '#166534'}`, borderRadius: '7px', color: s.active ? '#fca5a5' : '#4ade80', cursor: 'pointer', fontSize: '12px' }}>
                {s.active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </Shell>
  )
}
