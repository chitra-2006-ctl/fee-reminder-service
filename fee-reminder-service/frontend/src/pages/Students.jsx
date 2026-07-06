import React, { useEffect, useState } from 'react'
import api from '../api'
import PageHeader from '../components/PageHeader.jsx'
import Modal from '../components/Modal.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const EMPTY = { name: '', class_grade: '', admission_no: '', parent_name: '', email: '', phone: '' }

export default function Students() {
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const { push } = useToast()
  const { isAdmin } = useAuth()

  async function load(q) {
    const { data } = await api.get('/students', { params: q ? { search: q } : {} })
    setStudents(data)
  }

  useEffect(() => { load() }, [])

  function openCreate() {
    setForm(EMPTY)
    setEditingId(null)
    setModalOpen(true)
  }

  function openEdit(s) {
    setForm({
      name: s.name, class_grade: s.class_grade, admission_no: s.admission_no,
      parent_name: s.parent_name, email: s.email, phone: s.phone,
    })
    setEditingId(s.id)
    setModalOpen(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      if (editingId) {
        await api.put(`/students/${editingId}`, form)
        push('Student updated.', 'good')
      } else {
        await api.post('/students', form)
        push('Student added.', 'good')
      }
      setModalOpen(false)
      await load(search)
    } catch (err) {
      push('Could not save student. Check the fields and try again.', 'bad')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Remove this student and all associated fee records?')) return
    try {
      await api.delete(`/students/${id}`)
      push('Student removed.', 'good')
      await load(search)
    } catch (err) {
      push('Only admins can remove students.', 'bad')
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 01"
        title="Students"
        description="The people every reminder is written for -- keep contact details current."
        actions={<button className="btn-primary" onClick={openCreate}>Add student</button>}
      />

      <div className="toolbar">
        <input
          className="search-input"
          placeholder="Search by name, admission no. or class…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); load(e.target.value) }}
        />
      </div>

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Class</th>
              <th>Admission No.</th>
              <th>Parent / Guardian</th>
              <th>Email</th>
              <th>Phone</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 && (
              <tr><td colSpan={7} className="empty-cell">No students found.</td></tr>
            )}
            {students.map((s) => (
              <tr key={s.id}>
                <td className="cell-strong">{s.name}</td>
                <td>{s.class_grade}</td>
                <td className="mono">{s.admission_no}</td>
                <td>{s.parent_name}</td>
                <td>{s.email}</td>
                <td className="mono">{s.phone}</td>
                <td className="cell-actions">
                  <button className="btn-ghost btn-sm" onClick={() => openEdit(s)}>Edit</button>
                  {isAdmin && (
                    <button className="btn-ghost btn-sm danger" onClick={() => handleDelete(s.id)}>Remove</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit student' : 'Add student'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save student'}
            </button>
          </>
        }
      >
        <form className="form-grid" onSubmit={handleSave}>
          <label className="field">
            <span>Full name</span>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="field">
            <span>Class / Grade</span>
            <input value={form.class_grade} onChange={(e) => setForm({ ...form, class_grade: e.target.value })} />
          </label>
          <label className="field">
            <span>Admission number</span>
            <input value={form.admission_no} onChange={(e) => setForm({ ...form, admission_no: e.target.value })} />
          </label>
          <label className="field">
            <span>Parent / Guardian</span>
            <input value={form.parent_name} onChange={(e) => setForm({ ...form, parent_name: e.target.value })} />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="field">
            <span>Phone</span>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
        </form>
      </Modal>
    </div>
  )
}
