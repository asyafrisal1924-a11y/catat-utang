import {
  ArrowLeft,
  Plus,
  Minus,
  MessageCircle,
  Pencil,
  Trash2,
  Phone,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react'
import { formatRupiah, formatDate, buildWaReminderUrl } from '../lib/format'

/**
 * Halaman detail satu pelanggan: sisa utang, tombol catat utang/bayar,
 * tombol pengingat WhatsApp, dan riwayat transaksi pelanggan tersebut.
 */
export default function CustomerDetail({
  customer,
  transactions,
  remainingDebt,
  onBack,
  onEditCustomer,
  onDeleteCustomer,
  onOpenTransaction,
  onEditTransaction,
  onDeleteTransaction,
}) {
  const waUrl = buildWaReminderUrl(customer.name, customer.phone, remainingDebt)
  const canSendWa = Boolean(waUrl) && remainingDebt > 0

  return (
    <div className="space-y-4">
      {/* Header navigasi */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 py-1.5 pr-3 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          Kembali
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEditCustomer}
            className="p-2 rounded-xl text-slate-500 hover:text-teal-700 hover:bg-teal-50 cursor-pointer"
            title="Ubah data pelanggan"
            aria-label="Ubah data pelanggan"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  `Hapus pelanggan "${customer.name}" beserta seluruh riwayat utangnya?`
                )
              ) {
                onDeleteCustomer(customer.id)
              }
            }}
            className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
            title="Hapus pelanggan"
            aria-label="Hapus pelanggan"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Kartu Info & Sisa Utang Pelanggan */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900">{customer.name}</h2>
          <div className="flex items-center gap-1.5 text-sm text-slate-500">
            <Phone className="w-4 h-4" />
            <span>{customer.phone || 'Nomor WhatsApp belum diisi'}</span>
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Sisa Utang Saat Ini
          </p>
          <p
            className={`text-3xl font-extrabold mt-1 ${
              remainingDebt > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {formatRupiah(remainingDebt)}
          </p>
          {remainingDebt <= 0 && (
            <p className="text-xs font-medium text-emerald-700 mt-1">
              Lunas — tidak ada utang tersisa
            </p>
          )}
        </div>

        {/* Tombol Catat Utang & Catat Bayar */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onOpenTransaction('debt')}
            className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat Utang
          </button>
          <button
            type="button"
            onClick={() => onOpenTransaction('payment')}
            className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Minus className="w-4 h-4" />
            Catat Bayar
          </button>
        </div>

        {/* Tombol Pengingat WhatsApp */}
        {canSendWa ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            Ingatkan via WhatsApp
          </a>
        ) : (
          <div className="text-center text-xs text-slate-400 py-1">
            {!customer.phone
              ? 'Isi nomor WhatsApp pelanggan (ikon pensil di atas) untuk mengaktifkan tombol pengingat.'
              : 'Tombol pengingat WhatsApp aktif jika masih ada sisa utang.'}
          </div>
        )}
      </div>

      {/* Riwayat Transaksi Pelanggan */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-700 px-1">
          Riwayat Catatan ({transactions.length})
        </h3>

        {transactions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">
            Belum ada catatan utang atau pembayaran untuk pelanggan ini.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {transactions.map((tx) => {
              const isDebt = tx.type === 'debt'
              return (
                <div key={tx.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isDebt
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-emerald-50 text-emerald-600'
                      }`}
                    >
                      {isDebt ? (
                        <ArrowUpRight className="w-5 h-5" />
                      ) : (
                        <ArrowDownLeft className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {isDebt ? 'Utang' : 'Bayar / Cicilan'}
                      </p>
                      {tx.note && (
                        <p className="text-sm text-slate-600 truncate">{tx.note}</p>
                      )}
                      <p className="text-xs text-slate-400 mt-0.5">
                        {formatDate(tx.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-sm font-bold mr-1 ${
                        isDebt ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {isDebt ? '+' : '-'}
                      {formatRupiah(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      className="p-1.5 text-slate-400 hover:text-teal-700 rounded-lg cursor-pointer"
                      title="Ubah nominal atau catatan"
                      aria-label="Ubah nominal atau catatan"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Hapus catatan transaksi ini?')) {
                          onDeleteTransaction(tx.id)
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                      title="Hapus catatan"
                      aria-label="Hapus catatan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
