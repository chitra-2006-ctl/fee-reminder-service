import React, { useEffect, useState } from 'react'
import api from '../api'
import PageHeader from '../components/PageHeader.jsx'
import Modal from '../components/Modal.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const EMPTY = {
  name: '', channel: 'email', trigger_type: 'before_due', offset_days: 3,
  subject: '', body: '', is_active: true,
}

const TRIGGER_LABEL = {
  before_due: 'Days before due date',
  on_due: 'On the due date',
  overdue: 'Days after due date',
  receipt: 'On payment (receipt)',
}

export default function Templates() {
  const [templates, setTemplates] = useState([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const { push } = useToast()
  const { isAdmin } = useAuth()

  async function load() {
    const { data } = await api.get('/templates')
    setTemplates(data)
  }

  useEffect(() => { load() }, [])

  function openCreate() {
    setForm(EMPTY)
    setEditingId(null)
    setModalOpen(true)
  }

  function openEdit(t) {
    setForm({
      name: t.name, channel: t.channel, trigger_type: t.trigger_type,
      offset_days: t.offset_days, subject: t.subject, body: t.body, is_active: t.is_active,
    })
    setEditingId(t.id)
    setModalOpen(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, offset_days: Number(form.offset_days) }
      if (editingId) {
        await api.put(`/templates/${editingId}`, payload)
        push('Template updated.', 'good')
      } else {
        await api.post('/templates', payload)
        push('Template created.', 'good')
      }
      setModalOpen(false)
      await load()
    } catch (err) {
      push(err?.response?.data?.detail || 'Only admins can manage templates.', 'bad')
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(t) {
    try {
      await api.put(`/templates/${t.id}`, { is_active: !t.is_active })
      await load()
    } catch (err) {
      push('Only admins can change template status.', 'bad')
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this template? Existing schedules using it will remain but stop generating.')) return
    try {
      await api.delete(`/templates/${id}`)
      push('Template deleted.', 'good')
      await load()
    } catch (err) {
      push('Only admins can delete templates.', 'bad')
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Module 02"
        title="Notification Templates"
        description="The wording behind every reminder. Use {{student_name}}, {{parent_name}}, {{fee_type}}, {{amount}}, {{due_date}}, {{class_grade}} as placeholders."
        actions={isAdmin && <button className="btn-primary" onClick={openCreate}>New template</button>}
      />

      <div className="template-grid">
        {templates.map((t) => (
          <div key={t.id} className={'card template-card' + (t.is_active ? '' : ' template-inactive')}>
            <div className="template-card-head">
              <div>
                <h3>{t.name}</h3>
                <div className="card-sub">{TRIGGER_LABEL[t.trigger_type]} · {t.offset_days} day(s) · <span className="mono">{t.channel}</span></div>
              </div>
              <span className={'badge ' + (t.is_active ? 'badge-good' : 'badge-neutral')}>
                {t.is_active ? 'active' : 'paused'}
              </span>
            </div>
            {t.subject && <div className="template-subject">{t.subject}</div>}
            <p className="template-body">{t.body}</p>
            <div className="cell-actions">
              <button className="btn-ghost btn-sm" onClick={() => openEdit(t)}>Edit</button>
              {isAdmin && (
                <>
                  <button className="btn-ghost btn-sm" onClick={() => toggleActive(t)}>
                    {t.is_active ? 'Pause' : 'Activate'}
                  </button>
                  <button className="btn-ghost btn-sm danger" onClick={() => handleDelete(t.id)}>Delete</button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit template' : 'New template'}
        width={620}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save template'}
            </button>
          </>
        }
      >
        <form className="form-grid" onSubmit={handleSave}>
          <label className="field field-wide">
            <span>Template name</span>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="field">
            <span>Channel</span>
            <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
              <option value="email">Email</option>
              <option value="sms">SMS</option>
            </select>
          </label>
          <label className="field">
            <span>Trigger</span>
            <select value={form.trigger_type} onChange={(e) => setForm({ ...form, trigger_type: e.target.value })}>
              <option value="before_due">Before due date</option>
              <option value="on_due">On due date</option>
              <option value="overdue">After due date (overdue)</option>
              <option value="receipt">On payment (receipt)</option>
            </select>
          </label>
          <label className="field">
            <span>Offset (days)</span>
            <input type="number" min="0" value={form.offset_days} onChange={(e) => setForm({ ...form, offset_days: e.target.value })} />
          </label>
          <label className="field">
            <span>Subject (email only)</span>
            <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </label>
          <label className="field field-wide">
            <span>Message body</span>
            <textarea rows={6} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </label>
        </form>
      </Modal>
    </div>
  )
}
