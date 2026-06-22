import { useState, useEffect } from 'react'
import { load, save, KEYS, genId, R, fmtDate, fmtDateTime, today, addAudit, exportCSV } from '../data/storage.js'
import Shell from '../components/Shell.jsx'

const TABS = ['Checklists', 'Complete a Checklist', 'Audit Report']

export default function FoodSafety({ user, onBack }) {
  const [tab, setTab]           = useState(0)
  const [checklists, setChecklists] = useState([])
  const [entries, setEntries]   = useState([])
  const [active, setActive]     = useState(null)
  const [results, setResults]   = useState({})
  const [notes, setNotes]       = useState('')

  const load_ = () => {
    setChecklists(load(KEYS.CHECKLISTS, []))
    setEntries(load(KEYS.CHECKLIST_ENTRIES, []))
  }
  useEffect(load_, [])

  const submitChecklist = () => {
    if (!active) return
    const allPassed = active.items.every(item => results[item.id])
    const entry = {
      id: genId(), checklistId: active.id, date: today(),
      completedBy: user.name, results, notes,
      status: allPassed ? 'pass' : 'fail',
      ts: new Date().toISOString(),
    }
    save(KEYS.CHECKLIST_ENTRIES, [entry, ...load(KEYS.CHECKLIST_ENTRIES, [])])
    addAudit('Checklist Completed', `${active.name} — ${allPassed ? 'PASS' : 'FAIL'}`, user)
    load_()
    setActive(null); setResults({}); setNotes('')
    setTab(2)
  }

  const passCount = entries.filter(e => e.status === 'pass').length
  const failCount = entries.filter(e => e.status === 'fail').length

  return (
    <Shell title="Food Safety & Quality Control" subtitle="Digital Checklists · Temperature Logs · Audit History" onBack={onBack} user={user} accentColor="#166534">
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid #334155' }}>
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} style={{ padding: '10px 18px', border: 'none', borderBottom: `3px solid ${tab === i ? '#4ade80' : 'transparent'}`, backgroundColor: 'transparent', color: tab === i ? '#4ade80' : '#64748b', fontWeight: '700', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}>{t}</button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '24px' }}>
        {[
          { label: 'Active Checklists', value: checklists.filter(c => c.active).length, color: '#4ade80' },
          { label: 'Total Entries',     value: entries.length,                           color: '#818cf8' },
          { label: 'Pass',              value: passCount,                                color: '#34d399' },
          { label: 'Fail',              value: failCount,                                color: failCount > 0 ? '#ef4444' : '#34d399' },
        ].map(k => (
          <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
            <p style={{ margin: '0 0 4px', fontSize: '22px', fontWeight: '800', color: k.color }}>{k.value}</p>
            <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
          </div>
        ))}
      </div>

      {/* TAB 0: Checklists */}
      {tab === 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
          {checklists.map(cl => {
            const recent = entries.filter(e => e.checklistId === cl.id).slice(0, 1)[0]
            return (
              <div key={cl.id} style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: '700', fontSize: '16px', color: '#e2e8f0' }}>{cl.name}</p>
                    <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>{cl.frequency} · {cl.items.length} items</p>
                  </div>
                  <span style={{ backgroundColor: '#16a34a22', color: '#4ade80', border: '1px solid #16a34a44', fontSize: '11px', fontWeight: '700', padding: '3px 8px', borderRadius: '20px', height: 'fit-content', textTransform: 'capitalize' }}>{cl.active ? 'Active' : 'Inactive'}</span>
                </div>
                <div style={{ marginBottom: '14px' }}>
                  {cl.items.slice(0, 3).map(item => (
                    <p key={item.id} style={{ margin: '4px 0', fontSize: '12px', color: '#64748b' }}>• {item.label}</p>
                  ))}
                  {cl.items.length > 3 && <p style={{ margin: '4px 0', fontSize: '12px', color: '#475569' }}>...and {cl.items.length - 3} more</p>}
                </div>
                {recent && (
                  <div style={{ backgroundColor: recent.status === 'pass' ? '#16a34a1a' : '#dc26261a', border: `1px solid ${recent.status === 'pass' ? '#16a34a44' : '#dc262644'}`, borderRadius: '8px', padding: '8px 12px', marginBottom: '12px' }}>
                    <p style={{ margin: 0, fontSize: '12px', color: recent.status === 'pass' ? '#4ade80' : '#f87171' }}>
                      Last: {fmtDate(recent.date)} — {recent.status.toUpperCase()} by {recent.completedBy}
                    </p>
                  </div>
                )}
                <button onClick={() => { setActive(cl); setResults({}); setNotes(''); setTab(1) }}
                  style={{ padding: '8px 18px', backgroundColor: '#166534', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
                  Complete Now →
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* TAB 1: Complete a Checklist */}
      {tab === 1 && (
        <div style={{ maxWidth: '600px' }}>
          {!active ? (
            <div>
              <p style={{ color: '#64748b', marginBottom: '16px' }}>Select a checklist to complete:</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {checklists.filter(c => c.active).map(cl => (
                  <button key={cl.id} onClick={() => { setActive(cl); setResults({}); setNotes('') }}
                    style={{ padding: '16px 20px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#e2e8f0', fontWeight: '600', fontSize: '14px', cursor: 'pointer', textAlign: 'left' }}>
                    {cl.name} <span style={{ color: '#64748b', fontSize: '12px' }}>({cl.items.length} items)</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                  <h2 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: '700' }}>{active.name}</h2>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>{fmtDate(today())} · {user.name}</p>
                </div>
                <button onClick={() => { setActive(null); setResults({}) }} style={{ padding: '7px 14px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', fontSize: '13px' }}>← Back</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                {active.items.map(item => (
                  <div key={item.id} onClick={() => setResults(r => ({ ...r, [item.id]: !r[item.id] }))}
                    style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', backgroundColor: results[item.id] ? '#16a34a1a' : '#1e293b', border: `1px solid ${results[item.id] ? '#16a34a44' : '#334155'}`, borderRadius: '10px', padding: '14px', cursor: 'pointer', transition: 'background 0.1s' }}>
                    <div style={{ width: '22px', height: '22px', borderRadius: '6px', backgroundColor: results[item.id] ? '#16a34a' : '#0f172a', border: `2px solid ${results[item.id] ? '#16a34a' : '#475569'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '14px' }}>
                      {results[item.id] ? '✓' : ''}
                    </div>
                    <span style={{ fontSize: '14px', color: results[item.id] ? '#e2e8f0' : '#94a3b8', lineHeight: '1.4' }}>{item.label}</span>
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Notes / observations</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Any issues, temperatures, or notes..."
                  style={{ width: '100%', padding: '10px 12px', backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', resize: 'vertical', boxSizing: 'border-box' }} />
              </div>

              <div style={{ backgroundColor: '#0f172a', borderRadius: '10px', padding: '12px 16px', marginBottom: '20px' }}>
                <p style={{ margin: 0, fontSize: '14px', color: '#94a3b8' }}>
                  Completed: <strong style={{ color: '#4ade80' }}>{Object.values(results).filter(Boolean).length}</strong> / {active.items.length}
                  &nbsp;·&nbsp; Status: <strong style={{ color: active.items.every(i => results[i.id]) ? '#4ade80' : '#f87171' }}>
                    {active.items.every(i => results[i.id]) ? 'PASS' : 'INCOMPLETE / FAIL'}
                  </strong>
                </p>
              </div>

              <button onClick={submitChecklist}
                style={{ width: '100%', padding: '14px', backgroundColor: '#166534', border: 'none', borderRadius: '10px', color: 'white', fontWeight: '800', fontSize: '15px', cursor: 'pointer' }}>
                Submit Checklist ✓
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Audit Report */}
      {tab === 2 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>Checklist Completion History</h2>
            <button onClick={() => exportCSV('food_safety_audit.csv', ['Date', 'Checklist', 'Completed By', 'Status', 'Notes'],
              entries.map(e => [e.date, checklists.find(c => c.id === e.checklistId)?.name || e.checklistId, e.completedBy, e.status, e.notes])
            )} style={{ padding: '9px 16px', backgroundColor: '#065f46', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>↓ Export CSV</button>
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '550px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Date', 'Checklist', 'Completed By', 'Items', 'Status', 'Notes'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...entries].sort((a, b) => new Date(b.ts || b.date) - new Date(a.ts || a.date)).map(entry => {
                  const cl = checklists.find(c => c.id === entry.checklistId)
                  const passed = Object.values(entry.results || {}).filter(Boolean).length
                  const total  = cl?.items.length || 0
                  return (
                    <tr key={entry.id} style={{ borderTop: '1px solid #0f172a', backgroundColor: entry.status === 'fail' ? '#dc26260a' : 'transparent' }}>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(entry.date)}</td>
                      <td style={{ padding: '11px 14px', color: '#e2e8f0', fontWeight: '600' }}>{cl?.name || entry.checklistId}</td>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{entry.completedBy}</td>
                      <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{passed}/{total}</td>
                      <td style={{ padding: '11px 14px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px', backgroundColor: entry.status === 'pass' ? '#16a34a22' : '#dc262622', color: entry.status === 'pass' ? '#4ade80' : '#f87171', textTransform: 'uppercase' }}>
                          {entry.status}
                        </span>
                      </td>
                      <td style={{ padding: '11px 14px', color: '#64748b', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.notes || '—'}</td>
                    </tr>
                  )
                })}
                {entries.length === 0 && (
                  <tr><td colSpan="6" style={{ padding: '40px', textAlign: 'center', color: '#475569' }}>No checklist entries yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Shell>
  )
}
