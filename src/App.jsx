import { useState, useEffect } from 'react'
import { KEYS, load } from './data/storage.js'
import { initData } from './data/seed.js'

import OwnerDashboard  from './modules/OwnerDashboard.jsx'
import Production      from './modules/Production.jsx'
import Inventory       from './modules/Inventory.jsx'
import Traceability    from './modules/Traceability.jsx'
import AdminMenu       from './modules/AdminMenu.jsx'
import POS             from './modules/POS.jsx'
import DriverCashup    from './modules/DriverCashup.jsx'
import Financials      from './modules/Financials.jsx'
import Fleet           from './modules/Fleet.jsx'
import FoodSafety      from './modules/FoodSafety.jsx'
import Orders          from './modules/Orders.jsx'
import Wastage         from './modules/Wastage.jsx'
import BakeriesReports from './modules/BakeriesReports.jsx'

const MODULES = [
  { id: 'owner',       label: '🏭 Multi-Outlet Dashboard', color: '#1e3a5f', roles: ['owner'] },
  { id: 'production',  label: '🍞 Production',             color: '#7c3aed', roles: ['owner', 'production'] },
  { id: 'inventory',   label: '📦 Inventory & Stock',      color: '#1e40af', roles: ['owner', 'production', 'shop_manager'] },
  { id: 'traceability',label: '🔍 Traceability & Recall',  color: '#dc2626', roles: ['owner', 'production', 'finance'] },
  { id: 'admin',       label: '🛒 Shop Admin',             color: '#0A6C6B', roles: ['owner', 'shop_manager', 'cashier'] },
  { id: 'pos',         label: '💳 Quick POS',              color: '#0f766e', roles: ['owner', 'shop_manager'] },
  { id: 'driver',      label: '🚚 Driver Cash-up',         color: '#b45309', roles: ['owner', 'driver', 'finance'] },
  { id: 'financials',  label: '💰 Financials & Invoices',  color: '#065f46', roles: ['owner', 'finance'] },
  { id: 'reports',     label: '📊 Reports',                color: '#374151', roles: ['owner', 'finance', 'shop_manager'] },
  { id: 'wastage',     label: '🗑️ Wastage Log',           color: '#7f1d1d', roles: ['owner', 'production', 'shop_manager'] },
  { id: 'fleet',       label: '🔧 Fleet Management',       color: '#0e7490', roles: ['owner', 'finance'] },
  { id: 'foodsafety',  label: '✅ Food Safety & QC',       color: '#166534', roles: ['owner', 'production', 'shop_manager'] },
  { id: 'orders',      label: '📋 Orders & Customers',     color: '#9333ea', roles: ['owner', 'finance', 'shop_manager'] },
]

const MODULE_MAP = {
  owner:       OwnerDashboard,
  production:  Production,
  inventory:   Inventory,
  traceability: Traceability,
  admin:       AdminMenu,
  pos:         POS,
  driver:      DriverCashup,
  financials:  Financials,
  reports:     BakeriesReports,
  wastage:     Wastage,
  fleet:       Fleet,
  foodsafety:  FoodSafety,
  orders:      Orders,
}

const ROLE_HOME = {
  owner:        'owner',
  finance:      'financials',
  production:   'production',
  driver:       'driver',
  shop_manager: 'admin',
  cashier:      'admin',
}

const s = {
  page:   { minHeight: '100vh', backgroundColor: '#0f172a', color: 'white', fontFamily: 'system-ui, sans-serif' },
  card:   { backgroundColor: '#1e293b', borderRadius: '16px', padding: '28px', maxWidth: '420px', width: '100%', boxShadow: '0 25px 60px rgba(0,0,0,0.6)' },
  label:  { fontSize: '13px', color: '#94a3b8', marginBottom: '6px', display: 'block' },
  input:  { width: '100%', padding: '14px', marginBottom: '18px', backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '10px', color: 'white', fontSize: '15px', boxSizing: 'border-box', outline: 'none' },
  btnPri: { width: '100%', padding: '16px', backgroundColor: '#2563eb', border: 'none', borderRadius: '12px', color: 'white', fontWeight: '800', fontSize: '16px', cursor: 'pointer', letterSpacing: '0.5px' },
  error:  { color: '#f87171', fontSize: '13px', textAlign: 'center', marginBottom: '16px' },
}

export default function App() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [screen, setScreen]     = useState('login')
  const [user, setUser]         = useState(null)

  useEffect(() => { initData() }, [])

  const handleLogin = () => {
    const users = load(KEYS.USERS)
    const found = users.find(u => u.username === username.trim() && u.password === password && u.active !== false)
    if (found) {
      setUser(found)
      setScreen(ROLE_HOME[found.role] || 'owner')
      setError('')
    } else {
      setError('Invalid username or password.')
    }
  }

  const handleLogout = () => {
    setUser(null)
    setScreen('login')
    setUsername('')
    setPassword('')
  }

  if (user && screen !== 'login' && screen !== 'dashboard') {
    const Mod = MODULE_MAP[screen]
    if (Mod) return <Mod user={user} onBack={() => setScreen('dashboard')} onLogout={handleLogout} />
  }

  if (user && (screen === 'dashboard' || !MODULE_MAP[screen])) {
    const tiles = MODULES.filter(m => m.roles.includes(user.role))
    return (
      <div style={s.page}>
        <div style={{ backgroundColor: '#2563eb', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 20px rgba(37,99,235,0.4)', position: 'sticky', top: 0, zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <img src="/logo-main.png" alt="ShopFlow Bakeries" style={{ height: '44px', objectFit: 'contain' }} onError={e => { e.target.style.display = 'none' }} />
            <div>
              <h1 style={{ margin: 0, fontSize: '20px', fontWeight: '800' }}>ShopFlow Bakeries</h1>
              <p style={{ margin: 0, color: 'rgba(255,255,255,0.75)', fontSize: '12px' }}>Zero Hustle • Powered by ZeHuWo Pty Ltd</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ textAlign: 'right' }}>
              <p style={{ margin: 0, fontSize: '14px', fontWeight: '700' }}>{user.name}</p>
              <span style={{ backgroundColor: 'rgba(0,0,0,0.3)', color: 'white', fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px', textTransform: 'uppercase' }}>
                {user.role.replace('_', ' ')}
              </span>
            </div>
            <button onClick={handleLogout} style={{ padding: '8px 16px', backgroundColor: 'rgba(0,0,0,0.25)', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>
              Log out
            </button>
          </div>
        </div>

        <div style={{ padding: '28px', maxWidth: '1100px', margin: '0 auto' }}>
          <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>
            Welcome back, <strong style={{ color: '#e2e8f0' }}>{user.name}</strong>. Select a module to get started.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '14px' }}>
            {tiles.map(m => (
              <div key={m.id} onClick={() => setScreen(m.id)}
                style={{ backgroundColor: m.color, padding: '28px 18px', borderRadius: '14px', textAlign: 'center', cursor: 'pointer', fontWeight: '600', fontSize: '14px', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', transition: 'transform 0.1s, filter 0.1s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.04)'; e.currentTarget.style.filter = 'brightness(1.15)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.filter = 'brightness(1)' }}>
                {m.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ ...s.page, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ marginBottom: '28px', textAlign: 'center' }}>
        <img src="/logo-button.png" alt="ShopFlow Bakeries"
          style={{ width: '120px', height: '120px', objectFit: 'contain', borderRadius: '24px' }}
          onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex' }} />
        <div style={{ display: 'none', width: '120px', height: '120px', backgroundColor: '#2563eb', borderRadius: '24px', alignItems: 'center', justifyContent: 'center', fontSize: '48px', margin: '0 auto' }}>🍞</div>
        <p style={{ color: '#2563eb', fontSize: '13px', margin: '12px 0 4px', fontWeight: '600' }}>ShopFlow Bakeries</p>
        <p style={{ color: '#64748b', fontSize: '11px', margin: 0 }}>Zero Hustle • Powered by ZeHuWo Pty Ltd</p>
      </div>

      <div style={s.card}>
        <h2 style={{ textAlign: 'center', marginTop: 0, marginBottom: '28px', fontSize: '20px', color: '#e2e8f0' }}>Staff Login</h2>

        {error && <p style={s.error}>{error}</p>}

        <label style={s.label}>Username</label>
        <input type="text" placeholder="Enter your username" value={username}
          onChange={e => setUsername(e.target.value)}
          style={s.input} />

        <label style={s.label}>Password</label>
        <input type="password" placeholder="Enter your password" value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLogin()}
          style={{ ...s.input, marginBottom: '28px' }} />

        <button onClick={handleLogin} style={s.btnPri}>LOG IN →</button>

        <p style={{ textAlign: 'center', color: '#475569', fontSize: '12px', marginTop: '20px', marginBottom: 0 }}>
          Demo: owner / finance / prod / driver / shop — all pw: <strong>1234</strong>
        </p>
      </div>
    </div>
  )
}
