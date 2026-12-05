import { ArrowUpRight, ArrowDownLeft, History } from 'lucide-react'
import { formatRupiah, formatDate } from '../lib/format'

/**
 * Tab Riwayat: menampilkan seluruh catatan utang & pembayaran terbaru dari semua pelanggan.
 */
export default function HistoryTab({ transactions, customerMap, onSelectCustomer }) {
  if (transactions.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
        <History className="w-10 h-10 text-slate-300 mx-auto" />
        <p className="font-semibold text-slate-700">Belum Ada Riwayat</p>
        <p className="text-sm text-slate-500">
          Semua catatan utang dan pembayaran pelanggan akan muncul di sini.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-sm">
      {transactions.map((tx) => {
        const isDebt = tx.type === 'debt'
        const customer = customerMap[tx.customer_id]

        return (
          <button
            key={tx.id}
            type="button"
            onClick={() => customer && onSelectCustomer(customer.id)}
            className="w-full text-left p-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
          >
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
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {customer?.name || 'Pelanggan'}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {isDebt ? 'Catat Utang' : 'Catat Bayar'}
                  {tx.note ? ` • ${tx.note}` : ''}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {formatDate(tx.created_at)}
                </p>
              </div>
            </div>

            <span
              className={`text-sm font-bold shrink-0 ${
                isDebt ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {isDebt ? '+' : '-'}
              {formatRupiah(tx.amount)}
            </span>
          </button>
        )
      })}
    </div>
  )
}
