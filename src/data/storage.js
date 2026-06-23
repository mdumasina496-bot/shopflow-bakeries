export const KEYS = {
  USERS:             'sfb_users',
  OUTLETS:           'sfb_outlets',
  PRODUCTS:          'sfb_products',
  RECIPES:           'sfb_recipes',
  RAW_MATERIALS:     'sfb_raw_materials',
  BATCHES:           'sfb_batches',
  LOTS:              'sfb_lots',
  GRV:               'sfb_grv',
  TRANSFERS:         'sfb_transfers',
  SALES:             'sfb_sales',
  DRIVER_LOADOUTS:   'sfb_driver_loadouts',
  DRIVER_SALES:      'sfb_driver_sales',
  CASHUPS:           'sfb_cashups',
  INVOICES:          'sfb_invoices',
  CUSTOMERS:         'sfb_customers',
  ORDERS:            'sfb_orders',
  FLEET:             'sfb_fleet',
  MAINTENANCE:       'sfb_maintenance',
  FUEL:              'sfb_fuel',
  CHECKLISTS:        'sfb_checklists',
  CHECKLIST_ENTRIES: 'sfb_checklist_entries',
  AUDIT_LOG:         'sfb_audit_log',
  WASTAGE:           'sfb_wastage',
  ATTENDANCE:        'sfb_attendance',
  TILLS:             'sfb_tills',
  ASSIGNMENTS:       'sfb_assignments',
  STORE_CASHUPS:     'sfb_store_cashups',
  SHIFTS:            'sfb_shifts',
  VOIDS:             'sfb_voids',
}

export const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

export const load = (key, fallback = []) => {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch { return fallback }
}

export const save = (key, data) => localStorage.setItem(key, JSON.stringify(data))

export const R = (n) => `R ${(+(n || 0)).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
export const fmtDateTime = (d) => d ? new Date(d).toLocaleString('en-ZA', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
export const today = () => new Date().toISOString().slice(0, 10)
export const nowISO = () => new Date().toISOString()
export const daysFromNow = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
export const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10)

export const addAudit = (action, detail, user) => {
  const log = load(KEYS.AUDIT_LOG, [])
  log.unshift({ id: genId(), ts: nowISO(), action, detail, user: user?.name || 'System' })
  if (log.length > 500) log.splice(500)
  save(KEYS.AUDIT_LOG, log)
}

export const exportCSV = (filename, headers, rows) => {
  const lines = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
