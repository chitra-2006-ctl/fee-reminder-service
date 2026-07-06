import React from 'react'

const TONE_MAP = {
  paid: 'good',
  sent: 'good',
  pending: 'warn',
  overdue: 'bad',
  failed: 'bad',
  cancelled: 'neutral',
}

export default function StatusBadge({ status }) {
  const tone = TONE_MAP[status] || 'neutral'
  return <span className={`badge badge-${tone}`}>{status}</span>
}
