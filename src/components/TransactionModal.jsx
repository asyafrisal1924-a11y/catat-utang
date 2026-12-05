import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import { formatRupiah } from '../lib/format'

const QUICK_AMOUNTS = [10000, 20000, 50000, 100000]

/**
 * Modal untuk mencatat utang baru ('debt') atau pembayaran/cicilan ('payment').
 */
export default function TransactionModal({
  isOpen,
  type,
  customerName,
  remainingDebt,
  initialData,
  onClose,
  onSave,
}) {
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isDebt = type === 'debt'
  const isEdit = Boolean(initialData)

  useEffect(() => {
    if (isOpen) {
      setAmount(initialData?.amount ? String(initialData.amount) : '')
      setNote(initialData?.note || '')
      setError('')
    }
  }, [isOpen, type, initialData])

  if (!isOpen) return null

  function handleAmountChange(e) {
    const digitsOnly = e.target.value.replace(/\D/g, '')
    setAmount(digitsOnly)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const numAmount = Number(amount)
    if (!numAmount || numAmount <= 0) {
      setError('Masukkan nominal uang yang valid (lebih dari 0).')
      return
    }

    setSaving(true)
    setError('')
    try {
      await onSave({
        type,
        amount: numAmount,
        note: note.trim() || null,
      })
      onClose()
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan catatan.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isEdit
                ? isDebt
                  ? 'Ubah Catatan Utang'
                  : 'Ubah Catatan Bayar'
                : isDebt
                  ? 'Catat Utang Baru'
                  : 'Catat Pembayaran / Cicilan'}
            </h2>
            <p className="text-sm text-slate-500">Pelanggan: {customerName}</p>
          </div>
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
          <div className="space-y-2">
            <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-700">
              Nominal (Rupiah) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-slate-500">
                Rp
              </span>
              <input
                id="tx-amount"
                type="text"
                inputMode="numeric"
                required
                autoFocus
                value={amount ? Number(amount).toLocaleString('id-ID') : ''}
                onChange={handleAmountChange}
                placeholder="0"
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 text-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(String(val))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  {formatRupiah(val)}
                </button>
              ))}
              {!isDebt && remainingDebt > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(String(remainingDebt))}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-xs font-semibold text-teal-800 cursor-pointer"
                >
                  Lunasi ({formatRupiah(remainingDebt)})
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tx-note" className="block text-sm font-medium text-slate-700">
              Catatan <span className="text-slate-400 font-normal">(opsional)</span>
            </label>
            <input
              id="tx-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isDebt ? 'Contoh: Beras 5kg + minyak' : 'Contoh: Cicilan pertama'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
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
              className={`flex-1 py-2.5 px-4 rounded-xl text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer ${
                isDebt
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEdit ? 'Simpan Perubahan' : isDebt ? 'Simpan Utang' : 'Simpan Bayar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
