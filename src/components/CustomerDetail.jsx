import { useState } from 'react'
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
  CheckCircle2,
} from 'lucide-react'
import { formatRupiah, formatDate, buildWaReminderUrl, getInitials } from '../lib/format'
import ConfirmModal from './ConfirmModal'

const PAGE_SIZE = 20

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
  const [confirmState, setConfirmState] = useState(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const waUrl = buildWaReminderUrl(customer.name, customer.phone, remainingDebt)
  const canSendWa = Boolean(waUrl) && remainingDebt > 0
  const hasDebt = remainingDebt > 0
  const visibleTransactions = transactions.slice(0, visibleCount)

  return (
    <div className="space-y-4">
      {/* Header navigasi */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 py-1.5 px-2.5 -ml-2.5 rounded-xl hover:bg-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEditCustomer}
            className="p-2 rounded-xl text-slate-500 hover:text-teal-700 hover:bg-white transition-colors cursor-pointer"
            title="Ubah data pelanggan"
            aria-label="Ubah data pelanggan"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              setConfirmState({
                title: 'Hapus Pelanggan?',
                message: `Hapus pelanggan "${customer.name}" beserta seluruh riwayat utangnya?`,
                onConfirm: () => onDeleteCustomer(customer.id),
              })
            }
            className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-white transition-colors cursor-pointer"
            title="Hapus pelanggan"
            aria-label="Hapus pelanggan"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Kartu Info & Sisa Utang Pelanggan */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-base shrink-0 ${
                hasDebt
                  ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70'
                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70'
              }`}
            >
              {getInitials(customer.name)}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900 truncate">{customer.name}</h2>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {customer.phone || 'Nomor WhatsApp belum diisi'}
                </span>
              </div>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
              hasDebt
                ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
            }`}
          >
            {hasDebt ? 'Kasbon' : 'Lunas'}
          </span>
        </div>

        <div
          className={`rounded-2xl p-4 border ${
            hasDebt
              ? 'bg-gradient-to-br from-rose-50/80 to-orange-50/40 border-rose-100'
              : 'bg-gradient-to-br from-emerald-50/80 to-teal-50/40 border-emerald-100'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Sisa Utang Saat Ini
          </p>
          <p
            className={`text-3xl font-extrabold tabular-nums mt-1 ${
              hasDebt ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {formatRupiah(remainingDebt)}
          </p>
          {!hasDebt && (
            <p className="text-xs font-medium text-emerald-700 mt-1.5 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Tidak ada utang tersisa
            </p>
          )}
        </div>

        {/* Tombol Catat Utang & Catat Bayar */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onOpenTransaction('debt')}
            className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-sm shadow-rose-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat Utang
          </button>
          <button
            type="button"
            onClick={() => onOpenTransaction('payment')}
            className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/20 transition-all cursor-pointer"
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
            className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm shadow-emerald-500/20 transition-all"
          >
            <MessageCircle className="w-5 h-5" />
            Ingatkan via WhatsApp
          </a>
        ) : (
          <div className="text-center text-xs text-slate-400 py-0.5">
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
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500 shadow-xs">
            Belum ada catatan utang atau pembayaran untuk pelanggan ini.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-xs">
            {visibleTransactions.map((tx) => {
              const isDebt = tx.type === 'debt'
              return (
                <div key={tx.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isDebt
                          ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-100'
                          : 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100'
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
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatDate(tx.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`text-sm font-bold tabular-nums mr-1.5 ${
                        isDebt ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {isDebt ? '+' : '-'}
                      {formatRupiah(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      className="p-1.5 text-slate-400 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                      title="Ubah nominal atau catatan"
                      aria-label="Ubah nominal atau catatan"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: 'Hapus Catatan?',
                          message: `Hapus catatan ${tx.type === 'debt' ? 'utang' : 'pembayaran'} sebesar ${formatRupiah(tx.amount)}?`,
                          onConfirm: () => onDeleteTransaction(tx.id),
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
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

        {transactions.length > visibleCount && (
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="w-full py-2.5 rounded-xl bg-white border border-slate-200/80 text-sm font-semibold text-teal-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Muat lebih banyak ({transactions.length - visibleCount} tersisa)
          </button>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        onConfirm={() => confirmState?.onConfirm?.()}
        onClose={() => setConfirmState(null)}
      />
    </div>
  )
}
