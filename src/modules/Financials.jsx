import { useState, useEffect } from 'react'
import { load, KEYS, R, fmtDate, today, exportCSV } from '../data/storage.js'
import Shell from '../components/Shell.jsx'

const TABS = ['Overview', 'Invoices', 'VAT Report', 'P&L Summary']

export default function Financials({ user, onBack }) {
  const [tab, setTab]           = useState(0)
  const [invoices, setInvoices] = useState([])
  const [customers, setCustomers] = useState([])
  const [sales, setSales]       = useState([])
  const [cashups, setCashups]   = useState([])
  const [batches, setBatches]   = useState([])

  useEffect(() => {
    setInvoices(load(KEYS.INVOICES, []))
    setCustomers(load(KEYS.CUSTOMERS, []))
    setSales(load(KEYS.SALES, []))
    setCashups(load(KEYS.CASHUPS, []))
    setBatches(load(KEYS.BATCHES, []))
  }, [])

  const custName  = (id) => customers.find(c => c.id === id)?.name || id
  const totalInvoiced   = invoices.reduce((s, i) => s + i.total, 0)
  const totalPaid       = invoices.reduce((s, i) => s + i.paid, 0)
  const totalOutstanding = totalInvoiced - totalPaid
  const retailRevenue   = sales.reduce((s, i) => s + i.total, 0)
  const driverRevenue   = cashups.reduce((s, c) => s + c.cashCollected, 0)
  const totalRevenue    = totalPaid + retailRevenue + driverRevenue
  const productionCost  = batches.filter(b => b.status === 'completed').reduce((s, b) => s + b.totalCost, 0)

  const vatInvoices  = invoices.flatMap(inv => inv.items.filter(i => i.vatAmount > 0).map(i => ({ ...i, invNum: inv.invoiceNumber, date: inv.date })))
  const totalVat     = invoices.reduce((s, i) => s + i.vatAmount, 0)

  const exportInvoices = () => {
    exportCSV('invoices.csv',
      ['Invoice #', 'Date', 'Customer', 'Subtotal', 'VAT', 'Total', 'Paid', 'Status'],
      invoices.map(i => [i.invoiceNumber, i.date, custName(i.customerId), i.subtotal, i.vatAmount, i.total, i.paid, i.status])
    )
  }

  const exportVAT = () => {
    exportCSV('vat_report.csv',
      ['Invoice #', 'Date', 'Customer', 'Amount (excl)', 'VAT', 'Amount (incl)'],
      invoices.map(i => [i.invoiceNumber, i.date, custName(i.customerId), i.subtotal, i.vatAmount, i.total])
    )
  }

  const statusColor = { paid: '#16a34a', partial: '#f59e0b', outstanding: '#dc2626', draft: '#334155' }

  return (
    <Shell title="Financials & Reporting" subtitle="Invoicing · VAT · P&L · Cash Flow" onBack={onBack} user={user} accentColor="#065f46">
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid #334155' }}>
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} style={{ padding: '10px 18px', border: 'none', borderBottom: `3px solid ${tab === i ? '#34d399' : 'transparent'}`, backgroundColor: 'transparent', color: tab === i ? '#34d399' : '#64748b', fontWeight: '700', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' }}>{t}</button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 0 && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '28px' }}>
            {[
              { label: 'Total Revenue',        value: R(totalRevenue),       color: '#34d399', big: true },
              { label: 'Invoiced (Month)',      value: R(totalInvoiced),      color: '#60a5fa', big: true },
              { label: 'Outstanding',           value: R(totalOutstanding),   color: totalOutstanding > 0 ? '#f87171' : '#34d399', big: true },
              { label: 'Production Cost',       value: R(productionCost),     color: '#f59e0b', big: true },
              { label: 'Gross Profit Est.',     value: R(totalRevenue - productionCost), color: '#4ade80', big: true },
              { label: 'Invoices Open',         value: invoices.filter(i => i.status !== 'paid').length, color: '#fbbf24' },
            ].map(k => (
              <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '18px', textAlign: 'center' }}>
                <p style={{ margin: '0 0 4px', fontSize: k.big ? '17px' : '22px', fontWeight: '800', color: k.color }}>{k.value}</p>
                <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px' }}>
              <p style={{ margin: '0 0 14px', fontWeight: '700', fontSize: '14px', color: '#34d399' }}>Revenue Sources</p>
              {[
                { label: 'Wholesale Invoices (paid)', value: totalPaid },
                { label: 'Retail POS Sales',          value: retailRevenue },
                { label: 'Driver Route Sales',        value: driverRevenue },
              ].map(s => (
                <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #334155' }}>
                  <span style={{ color: '#94a3b8', fontSize: '13px' }}>{s.label}</span>
                  <span style={{ color: '#e2e8f0', fontWeight: '700' }}>{R(s.value)}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 0', fontWeight: '800' }}>
                <span style={{ color: '#94a3b8' }}>TOTAL</span>
                <span style={{ color: '#34d399', fontSize: '16px' }}>{R(totalRevenue)}</span>
              </div>
            </div>

            <div style={{ backgroundColor: '#1e293b', borderRadius: '14px', padding: '20px' }}>
              <p style={{ margin: '0 0 14px', fontWeight: '700', fontSize: '14px', color: '#fbbf24' }}>Invoice Status</p>
              {['paid', 'partial', 'outstanding'].map(status => {
                const count = invoices.filter(i => i.status === status).length
                const amount = invoices.filter(i => i.status === status).reduce((s, i) => s + i.total, 0)
                return (
                  <div key={status} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #334155' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span style={{ backgroundColor: statusColor[status] + '22', color: statusColor[status], border: `1px solid ${statusColor[status]}44`, fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px', textTransform: 'capitalize' }}>{status}</span>
                      <span style={{ color: '#64748b', fontSize: '13px' }}>{count} inv.</span>
                    </div>
                    <span style={{ color: '#e2e8f0', fontWeight: '700' }}>{R(amount)}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* INVOICES */}
      {tab === 1 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>Invoices</h2>
            <button onClick={exportInvoices} style={{ padding: '9px 18px', backgroundColor: '#065f46', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>↓ Export to CSV</button>
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '700px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Invoice #', 'Date', 'Customer', 'Subtotal', 'VAT', 'Total', 'Paid', 'Outstanding', 'Status'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...invoices].sort((a, b) => new Date(b.date) - new Date(a.date)).map(inv => (
                  <tr key={inv.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#60a5fa', fontSize: '12px' }}>{inv.invoiceNumber}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(inv.date)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0' }}>{custName(inv.customerId)}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{R(inv.subtotal)}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{R(inv.vatAmount)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0', fontWeight: '700' }}>{R(inv.total)}</td>
                    <td style={{ padding: '11px 14px', color: '#34d399' }}>{R(inv.paid)}</td>
                    <td style={{ padding: '11px 14px', color: inv.total - inv.paid > 0 ? '#f87171' : '#34d399', fontWeight: '600' }}>{R(inv.total - inv.paid)}</td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: (statusColor[inv.status] || '#334155') + '22', color: statusColor[inv.status] || '#94a3b8', textTransform: 'capitalize' }}>
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VAT */}
      {tab === 2 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: '700' }}>VAT Report</h2>
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>15% VAT applicable on biscuits and rusks only (bread is zero-rated in SA)</p>
            </div>
            <button onClick={exportVAT} style={{ padding: '9px 18px', backgroundColor: '#065f46', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>↓ Export CSV</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '24px' }}>
            {[
              { label: 'Total Ex-VAT Sales', value: R(invoices.reduce((s, i) => s + i.subtotal, 0)), color: '#34d399' },
              { label: 'Total VAT Collected', value: R(totalVat), color: '#60a5fa' },
              { label: 'Total Incl. VAT', value: R(totalInvoiced), color: '#818cf8' },
            ].map(k => (
              <div key={k.label} style={{ backgroundColor: '#1e293b', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
                <p style={{ margin: '0 0 4px', fontSize: '17px', fontWeight: '800', color: k.color }}>{k.value}</p>
                <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{k.label}</p>
              </div>
            ))}
          </div>
          <div style={{ backgroundColor: '#1e293b', borderRadius: '12px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '600px' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Invoice #', 'Date', 'Customer', 'Excl. VAT', 'VAT (15%)', 'Incl. VAT'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map(inv => (
                  <tr key={inv.id} style={{ borderTop: '1px solid #0f172a' }}>
                    <td style={{ padding: '11px 14px', fontWeight: '700', color: '#60a5fa', fontSize: '12px' }}>{inv.invoiceNumber}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{fmtDate(inv.date)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0' }}>{custName(inv.customerId)}</td>
                    <td style={{ padding: '11px 14px', color: '#94a3b8' }}>{R(inv.subtotal)}</td>
                    <td style={{ padding: '11px 14px', color: '#60a5fa' }}>{R(inv.vatAmount)}</td>
                    <td style={{ padding: '11px 14px', color: '#e2e8f0', fontWeight: '700' }}>{R(inv.total)}</td>
                  </tr>
                ))}
                <tr style={{ borderTop: '2px solid #334155', backgroundColor: '#0f172a' }}>
                  <td colSpan="3" style={{ padding: '12px 14px', fontWeight: '800', color: '#94a3b8' }}>TOTALS</td>
                  <td style={{ padding: '12px 14px', fontWeight: '800', color: '#34d399' }}>{R(invoices.reduce((s, i) => s + i.subtotal, 0))}</td>
                  <td style={{ padding: '12px 14px', fontWeight: '800', color: '#60a5fa' }}>{R(totalVat)}</td>
                  <td style={{ padding: '12px 14px', fontWeight: '800', color: '#e2e8f0' }}>{R(totalInvoiced)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* P&L */}
      {tab === 3 && (
        <div style={{ maxWidth: '600px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>P&L Summary (Month to Date)</h2>
            <button onClick={() => exportCSV('pl_summary.csv', ['Category', 'Amount'], [
              ['Wholesale Revenue', totalPaid],
              ['Retail Revenue', retailRevenue],
              ['Driver Revenue', driverRevenue],
              ['Total Revenue', totalRevenue],
              ['Production Cost', productionCost],
              ['Gross Profit', totalRevenue - productionCost],
            ])} style={{ padding: '9px 18px', backgroundColor: '#065f46', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '700', fontSize: '12px', cursor: 'pointer' }}>↓ Export CSV</button>
          </div>

          <div style={{ backgroundColor: '#1e293b', borderRadius: '14px', overflow: 'hidden' }}>
            {[
              { label: 'Revenue', isHeader: true },
              { label: 'Wholesale (invoiced & paid)', value: totalPaid, indent: true },
              { label: 'Retail POS',                  value: retailRevenue, indent: true },
              { label: 'Driver Routes',               value: driverRevenue, indent: true },
              { label: 'TOTAL REVENUE', value: totalRevenue, bold: true, color: '#34d399' },
              { label: '', divider: true },
              { label: 'Cost of Goods', isHeader: true },
              { label: 'Production Cost (completed batches)', value: productionCost, indent: true, negative: true },
              { label: 'GROSS PROFIT', value: totalRevenue - productionCost, bold: true, color: (totalRevenue - productionCost) >= 0 ? '#4ade80' : '#ef4444' },
              { label: '', divider: true },
              { label: 'Gross Margin %', value: totalRevenue > 0 ? `${((totalRevenue - productionCost) / totalRevenue * 100).toFixed(1)}%` : '—', bold: true, color: '#818cf8', noR: true },
            ].map((row, i) => {
              if (row.isHeader) return (
                <div key={i} style={{ padding: '12px 20px', backgroundColor: '#0f172a' }}>
                  <p style={{ margin: 0, fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{row.label}</p>
                </div>
              )
              if (row.divider) return <div key={i} style={{ height: '1px', backgroundColor: '#334155' }} />
              return (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: `${row.bold ? '14px' : '10px'} 20px`, borderBottom: '1px solid #0f172a', backgroundColor: row.bold ? '#0f172a' : 'transparent' }}>
                  <span style={{ color: row.bold ? '#e2e8f0' : '#94a3b8', fontSize: row.bold ? '15px' : '14px', fontWeight: row.bold ? '800' : '400', paddingLeft: row.indent ? '12px' : '0' }}>{row.label}</span>
                  <span style={{ color: row.color || (row.negative ? '#f87171' : '#e2e8f0'), fontWeight: row.bold ? '800' : '600', fontSize: row.bold ? '16px' : '14px' }}>
                    {row.noR ? row.value : (typeof row.value === 'number' ? R(row.value) : row.value || '')}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </Shell>
  )
}
