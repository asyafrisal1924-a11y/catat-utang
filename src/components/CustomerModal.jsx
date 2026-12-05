import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'

/**
 * Modal untuk menambah atau mengubah data pelanggan (Nama & Nomor WhatsApp).
 */
export default function CustomerModal({ isOpen, onClose, onSave, initialData }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name || '')
      setPhone(initialData?.phone || '')
      setError('')
    }
  }, [isOpen, initialData])

  if (!isOpen) return null

  async function handleSubmit(e) {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Nama pelanggan wajib diisi.')
      return
    }

    setSaving(true)
    setError('')
    try {
      await onSave({
        name: trimmedName,
        phone: phone.trim() || null,
      })
      onClose()
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan data pelanggan.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {initialData ? 'Ubah Data Pelanggan' : 'Tambah Pelanggan Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="customer-name" className="block text-sm font-medium text-slate-700">
              Nama Pelanggan <span className="text-red-500">*</span>
            </label>
            <input
              id="customer-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Bu Siti / Pak Budi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="customer-phone" className="block text-sm font-medium text-slate-700">
              Nomor WhatsApp <span className="text-slate-400 font-normal">(opsional)</span>
            </label>
            <input
              id="customer-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contoh: 081234567890"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <p className="text-xs text-slate-500">
              Diperlukan jika ingin mengirim pengingat lewat tombol WhatsApp.
            </p>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
