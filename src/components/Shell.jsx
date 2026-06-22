export default function Shell({ title, subtitle, onBack, user, children, actions, accentColor = '#2563eb' }) {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', color: 'white' }}>
      <div style={{
        backgroundColor: accentColor, padding: '10px 20px',
        display: 'flex', alignItems: 'center', gap: '12px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.4)', position: 'sticky', top: 0, zIndex: 10,
      }}>
        {onBack && (
          <button onClick={onBack} style={{
            background: 'rgba(0,0,0,0.25)', border: 'none', borderRadius: '8px',
            color: 'white', padding: '7px 14px', cursor: 'pointer',
            fontSize: '14px', fontWeight: '700', whiteSpace: 'nowrap', flexShrink: 0,
          }}>← Back</button>
        )}
        <img src="/logo-main.png" alt="ShopFlow Bakeries"
          style={{ height: '36px', objectFit: 'contain', flexShrink: 0 }}
          onError={e => { e.target.style.display = 'none' }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: '17px', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</h1>
          {subtitle && <p style={{ margin: 0, fontSize: '11px', color: 'rgba(255,255,255,0.75)' }}>{subtitle}</p>}
        </div>
        {user && (
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <p style={{ margin: 0, fontSize: '13px', fontWeight: '700' }}>{user.name}</p>
            <span style={{
              backgroundColor: 'rgba(0,0,0,0.3)', color: 'white',
              fontSize: '10px', fontWeight: '700', padding: '2px 8px',
              borderRadius: '20px', textTransform: 'uppercase',
            }}>{user.role.replace('_', ' ')}</span>
          </div>
        )}
        {actions && <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>{actions}</div>}
      </div>
      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        {children}
      </div>
    </div>
  )
}
