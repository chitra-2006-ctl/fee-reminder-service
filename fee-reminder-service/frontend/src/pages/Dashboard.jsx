import React, { useEffect, useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'
import api from '../api'
import PageHeader from '../components/PageHeader.jsx'
import StatCard from '../components/StatCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const currency = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const { push } = useToast()
  const { isAdmin } = useAuth()

  async function load() {
    const [statsRes, logsRes] = await Promise.all([
      api.get('/dashboard/stats'),
      api.get('/logs', { params: { limit: 6 } }),
    ])
    setStats(statsRes.data)
    setLogs(logsRes.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleGenerate() {
    setRunning(true)
    try {
      const { data } = await api.post('/reminders/generate')
      push(data.message, 'good')
      await load()
    } catch (e) {
      push('Could not generate schedules.', 'bad')
    } finally {
      setRunning(false)
    }
  }

  async function handleTrigger() {
    setRunning(true)
    try {
      const { data } = await api.post('/reminders/trigger')
      push(data.message, data.failed > 0 ? 'warn' : 'good')
      await load()
    } catch (e) {
      push(e?.response?.data?.detail || 'Only admins can trigger reminders.', 'bad')
    } finally {
      setRunning(false)
    }
  }

  if (loading || !stats) {
    return <div className="loading-block">Loading dashboard…</div>
  }

  const pieData = [
    { name: 'Paid', value: stats.paid_amount, color: '#2E9E6D' },
    { name: 'Pending / Overdue', value: stats.pending_amount, color: '#E2992B' },
  ]

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="A daily read on dues, deadlines, and how reminders are performing."
        actions={
          <>
            <button className="btn-secondary" onClick={handleGenerate} disabled={running}>
              Generate schedules
            </button>
            {isAdmin && (
              <button className="btn-primary" onClick={handleTrigger} disabled={running}>
                {running ? 'Running…' : 'Trigger reminders now'}
              </button>
            )}
          </>
        }
      />

      <div className="slip-row">
        <StatCard label="Students on record" value={stats.total_students} tone="default" />
        <StatCard label="Fee records" value={stats.total_fee_records} tone="default" />
        <StatCard label="Overdue accounts" value={stats.overdue_count} tone="bad" />
        <StatCard label="Due within 7 days" value={stats.upcoming_due_7_days} tone="warn" />
        <StatCard label="Reminders sent today" value={stats.reminders_sent_today} tone="good" />
        <StatCard label="Reminders pending" value={stats.reminders_pending} tone="default" />
      </div>

      <div className="dash-grid">
        <div className="card">
          <div className="card-header">
            <h3>Collections snapshot</h3>
            <span className="card-sub">Paid vs. outstanding amount</span>
          </div>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => currency(v)} />
                <Legend verticalAlign="bottom" height={30} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="dash-total-row">
            <div><span className="mono">{currency(stats.paid_amount)}</span><label>Collected</label></div>
            <div><span className="mono">{currency(stats.pending_amount)}</span><label>Outstanding</label></div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Recent delivery activity</h3>
            <span className="card-sub">Latest reminders and receipts sent</span>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Recipient</th>
                <th>Channel</th>
                <th>Status</th>
                <th>Sent</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 && (
                <tr><td colSpan={4} className="empty-cell">No notifications sent yet. Generate schedules to get started.</td></tr>
              )}
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{log.recipient_name}</td>
                  <td className="mono">{log.channel}</td>
                  <td><StatusBadge status={log.status} /></td>
                  <td className="mono">{new Date(log.sent_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
