import React, { useEffect, useState } from 'react'
import api from '../api'
import PageHeader from '../components/PageHeader.jsx'
import Modal from '../components/Modal.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const EMPTY = { student_id: '', fee_type: '', amount: '', due_date: '', status: 'pending', notes: '' }
const FEE_TYPES = ['Tuition Fee', 'Transport Fee', 'Exam Fee', 'Library Fee', 'Hostel Fee', 'Activity Fee']

function toDateInput(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : ''
}

export default function FeeRecords() {
  const [records, setRecords] = useState([])
  const [students, setStudents] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const { push } = useToast()
  const { isAdmin } = useAuth()

  async function load(status) {
    const { data } = await api.get('/fee-records', { params: status ? { status } : {} })
    setRecords(data)
  }

  async function loadStudents() {
    const { data } = await api.get('/students')
    setStudents(data)
  }

  useEffect(() => { load(); loadStudents() }, [])

  function openCreate() {
    setForm(EMPTY)
    setEditingId(null)
    setModalOpen(true)
  }

  function openEdit(r) {
    setForm({
      student_id: r.student_id, fee_type: r.fee_type, amount: r.amount,
      due_date: toDateInput(r.due_date), status: r.status, notes: r.notes || '',
    })
    setEditingId(r.id)
    setModalOpen(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, student_id: Number(form.student_id), amount: Number(form.amount) }
      if (editingId) {
        await api.put(`/fee-records/${editingId}`, payload)
        push('Fee record updated.', 'good')
      } else {
        await api.post('/fee-records', payload)
        push('Fee record added.', 'good')
      }
      setModalOpen(false)
      await load(statusFilter)
    } catch (err) {
      push('Could not save fee record. Check the fields and try again.', 'bad')
    } finally {
      setSaving(false)
    }
  }

  async function markPaid(r) {
    try {
      await api.put(`/fee-records/${r.id}`, { status: 'paid' })
      push(`Marked as paid -- receipt sent to ${r.student?.name || 'student'}.`, 'good')
      await load(statusFilter)
    } catch (err) {
      push('Could not update payment status.', 'bad')
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this fee record?')) return
    try {
      await api.delete(`/fee-records/${id}`)
      push('Fee record deleted.', 'good')
      await load(statusFilter)
    } catch (err) {
      push('Only admins can delete fee records.', 'bad')
    }
  }

  const currency = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`

  return (
    <div>
      <PageHeader
        eyebrow="Module 01"
        title="Fee Records"
        description="Every due, its amount, and where it stands -- pending, paid, or overdue."
        actions={<button className="btn-primary" onClick={openCreate}>Add fee record</button>}
      />

      <div className="toolbar">
        {['', 'pending', 'overdue', 'paid'].map((s) => (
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
              <th>Fee type</th>
              <th>Amount</th>
              <th>Due date</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 && (
              <tr><td colSpan={6} className="empty-cell">No fee records match this filter.</td></tr>
            )}
            {records.map((r) => (
              <tr key={r.id}>
                <td className="cell-strong">{r.student?.name}</td>
                <td>{r.fee_type}</td>
                <td className="mono">{currency(r.amount)}</td>
                <td className="mono">{new Date(r.due_date).toLocaleDateString()}</td>
                <td><StatusBadge status={r.status} /></td>
                <td className="cell-actions">
                  {r.status !== 'paid' && (
                    <button className="btn-ghost btn-sm" onClick={() => markPaid(r)}>Mark paid</button>
                  )}
                  <button className="btn-ghost btn-sm" onClick={() => openEdit(r)}>Edit</button>
                  {isAdmin && (
                    <button className="btn-ghost btn-sm danger" onClick={() => handleDelete(r.id)}>Delete</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit fee record' : 'Add fee record'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save record'}
            </button>
          </>
        }
      >
        <form className="form-grid" onSubmit={handleSave}>
          <label className="field">
            <span>Student</span>
            <select required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
              <option value="" disabled>Select a student</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} -- {s.class_grade}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Fee type</span>
            <select required value={form.fee_type} onChange={(e) => setForm({ ...form, fee_type: e.target.value })}>
              <option value="" disabled>Select fee type</option>
              {FEE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Amount (Rs.)</span>
            <input required type="number" min="1" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </label>
          <label className="field">
            <span>Due date</span>
            <input required type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </label>
          <label className="field">
            <span>Status</span>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
              <option value="paid">Paid</option>
            </select>
          </label>
          <label className="field field-wide">
            <span>Notes</span>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>
        </form>
      </Modal>
    </div>
  )
}
