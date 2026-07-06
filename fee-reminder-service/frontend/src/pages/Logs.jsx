import React, { useEffect, useState } from 'react'
import api from '../api'
import PageHeader from '../components/PageHeader.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

export default function Logs() {
  const [logs, setLogs] = useState([])
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(null)

  async function load(params = {}) {
    const { data } = await api.get('/logs', { params })
    setLogs(data)
  }

  useEffect(() => { load() }, [])

  function applyFilters(nextStatus = status, nextSearch = search) {
    const params = {}
    if (nextStatus) params.status = nextStatus
    if (nextSearch) params.search = nextSearch
    load(params)
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 03 -- Delivery Log"
        title="Delivery Log"
        description="A record of every reminder and receipt the system has attempted to send."
      />

      <div className="toolbar">
        {['', 'sent', 'failed'].map((s) => (
          <button
            key={s || 'all'}
            className={'chip' + (status === s ? ' chip-active' : '')}
            onClick={() => { setStatus(s); applyFilters(s, search) }}
          >
            {s || 'All'}
          </button>
        ))}
        <input
          className="search-input"
          placeholder="Search by recipient name…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); applyFilters(status, e.target.value) }}
        />
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Recipient</th>
              <th>Contact</th>
              <th>Channel</th>
              <th>Status</th>
              <th>Triggered by</th>
              <th>Sent at</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 && (
              <tr><td colSpan={6} className="empty-cell">No delivery attempts recorded yet.</td></tr>
            )}
            {logs.map((log) => (
              <React.Fragment key={log.id}>
                <tr className="row-clickable" onClick={() => setExpanded(expanded === log.id ? null : log.id)}>
                  <td className="cell-strong">{log.recipient_name}</td>
                  <td className="mono">{log.recipient_contact || '—'}</td>
                  <td className="mono">{log.channel}</td>
                  <td><StatusBadge status={log.status} /></td>
                  <td className="mono">{log.triggered_by}</td>
                  <td className="mono">{new Date(log.sent_at).toLocaleString()}</td>
                </tr>
                {expanded === log.id && (
                  <tr className="row-detail">
                    <td colSpan={6}>
                      <div className="log-detail">
                        {log.subject && <div className="log-detail-subject">{log.subject}</div>}
                        <pre className="log-detail-body">{log.message}</pre>
                        {log.error_message && <div className="log-detail-error">Error: {log.error_message}</div>}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
