import React from 'react'

export default function StatCard({ label, value, sub, tone = 'default' }) {
  return (
    <div className={`slip-card tone-${tone}`}>
      <div className="slip-perforation" aria-hidden="true" />
      <div className="slip-body">
        <div className="slip-label">{label}</div>
        <div className="slip-value">{value}</div>
        {sub && <div className="slip-sub">{sub}</div>}
      </div>
    </div>
  )
}
