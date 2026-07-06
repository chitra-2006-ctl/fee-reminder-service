import React, { useEffect, useState } from 'react'
import api from '../api'
import PageHeader from '../components/PageHeader.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function Reminders() {
  const [schedules, setSchedules] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [busy, setBusy] = useState(false)
  const { push } = useToast()
  const { isAdmin } = useAuth()

  async function load(status) {
    const { data } = await api.get('/reminders', { params: status ? { status } : {} })
    setSchedules(data)
  }

  useEffect(() => { load() }, [])

  async function handleGenerate() {
    setBusy(true)
    try {
      const { data } = await api.post('/reminders/generate')
      push(data.message, 'good')
      await load(statusFilter)
    } catch (e) {
      push('Could not generate schedules.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  async function handleTrigger() {
    setBusy(true)
    try {
      const { data } = await api.post('/reminders/trigger')
      push(data.message, data.failed > 0 ? 'warn' : 'good')
      await load(statusFilter)
    } catch (e) {
      push(e?.response?.data?.detail || 'Only admins can trigger reminders.', 'bad')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 02 -- Schedule Engine"
        title="Reminder Schedule"
        description="Every reminder queued against a due date, generated from your active templates."
        actions={
          <>
            <button className="btn-secondary" onClick={handleGenerate} disabled={busy}>
              Generate from fee records
            </button>
            {isAdmin && (
              <button className="btn-primary" onClick={handleTrigger} disabled={busy}>
                {busy ? 'Working…' : 'Admin trigger: send due now'}
              </button>
            )}
          </>
        }
      />

      {!isAdmin && (
        <div className="info-banner">
          Manual triggering is restricted to admin accounts. Reminders will still send automatically
          on schedule via the background engine.
        </div>
      )}

      <div className="toolbar">
        {['', 'pending', 'sent', 'failed', 'cancelled'].map((s) => (
          <button
            key={s || 'all'}
            className={'chip' + (statusFilter === s ? ' chip-active' : '')}
            onClick={() => { setStatusFilter(s); load(s) }}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Fee</th>
              <th>Template</th>
              <th>Channel</th>
              <th>Scheduled for</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {schedules.length === 0 && (
              <tr><td colSpan={6} className="empty-cell">No reminder schedules yet -- click "Generate from fee records" to build the queue.</td></tr>
            )}
            {schedules.map((s) => (
              <tr key={s.id}>
                <td className="cell-strong">{s.fee_record?.student?.name}</td>
                <td>{s.fee_record?.fee_type} · <span className="mono">Rs. {Number(s.fee_record?.amount || 0).toLocaleString('en-IN')}</span></td>
                <td>{s.template?.name}</td>
                <td className="mono">{s.channel}</td>
                <td className="mono">{new Date(s.scheduled_date).toLocaleString()}</td>
                <td><StatusBadge status={s.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
