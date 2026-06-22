export default function Shell({ title, subtitle, onBack, user, children, actions, accentColor = '#2563eb' }) {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', color: 'white' }}>
      <style>{`
        .shell-subtitle { display: block; }
        .shell-logo { display: block !important; }
        .shell-username { display: block; }
        @media (max-width: 600px) {
          .shell-subtitle { display: none !important; }
          .shell-logo { display: none !important; }
          .shell-username { display: none !important; }
        }
      `}</style>
      <div style={{
        backgroundColor: accentColor, padding: '10px 14px',
        display: 'flex', alignItems: 'center', gap: '10px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.4)', position: 'sticky', top: 0, zIndex: 10,
      }}>
        {onBack && (
          <button onClick={onBack} style={{
            background: 'rgba(0,0,0,0.25)', border: 'none', borderRadius: '8px',
            color: 'white', padding: '7px 12px', cursor: 'pointer',
            fontSize: '13px', fontWeight: '700', whiteSpace: 'nowrap', flexShrink: 0,
          }}>← Back</button>
        )}
        <img src="/logo-main.png" alt="ShopFlow Bakeries" className="shell-logo"
          style={{ height: '30px', objectFit: 'contain', flexShrink: 0 }}
          onError={e => { e.target.style.display = 'none' }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: '15px', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</h1>
          {subtitle && <p className="shell-subtitle" style={{ margin: 0, fontSize: '11px', color: 'rgba(255,255,255,0.75)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{subtitle}</p>}
        </div>
        {user && (
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <p className="shell-username" style={{ margin: 0, fontSize: '12px', fontWeight: '700' }}>{user.name}</p>
            <span style={{
              backgroundColor: 'rgba(0,0,0,0.3)', color: 'white',
              fontSize: '10px', fontWeight: '700', padding: '2px 8px',
              borderRadius: '20px', textTransform: 'uppercase', whiteSpace: 'nowrap',
            }}>{user.role.replace('_', ' ')}</span>
          </div>
        )}
        {actions && <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>{actions}</div>}
      </div>
      <div style={{ padding: '16px', maxWidth: '1200px', margin: '0 auto' }}>
        {children}
      </div>
    </div>
  )
}
