import { useMemo, useState } from 'react'
import { ArrowUpRight, ArrowDownLeft, History, Download } from 'lucide-react'
import { formatRupiah, formatDate } from '../lib/format'

const PERIOD_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'today', label: 'Hari Ini' },
  { id: 'week', label: '7 Hari' },
  { id: 'month', label: 'Bulan Ini' },
]

const PAGE_SIZE = 30

function escapeCsvCell(value) {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * Tab Riwayat: menampilkan catatan utang & pembayaran dengan filter periode,
 * ringkasan arus periode, paginasi, dan ekspor CSV.
 */
export default function HistoryTab({ transactions, customerMap, onSelectCustomer }) {
  const [period, setPeriod] = useState('all')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const filteredTransactions = useMemo(() => {
    if (period === 'all') return transactions
    const now = new Date()
    let startTime = 0
    if (period === 'today') {
      startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    } else if (period === 'week') {
      startTime = now.getTime() - 7 * 24 * 60 * 60 * 1000
    } else if (period === 'month') {
      startTime = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
    }
    return transactions.filter((tx) => new Date(tx.created_at).getTime() >= startTime)
  }, [transactions, period])

  const { totalDebt, totalPayment } = useMemo(() => {
    let debt = 0
    let payment = 0
    for (const tx of filteredTransactions) {
      if (tx.type === 'debt') debt += Number(tx.amount) || 0
      else payment += Number(tx.amount) || 0
    }
    return { totalDebt: debt, totalPayment: payment }
  }, [filteredTransactions])

  const visibleTransactions = filteredTransactions.slice(0, visibleCount)

  function handleExportCsv() {
    const header = ['Tanggal', 'Pelanggan', 'No HP', 'Tipe', 'Nominal', 'Catatan']
    const rows = filteredTransactions.map((tx) => {
      const cust = customerMap[tx.customer_id]
      return [
        formatDate(tx.created_at),
        cust?.name || 'Pelanggan',
        cust?.phone || '',
        tx.type === 'debt' ? 'Utang' : 'Bayar',
        tx.amount,
        tx.note || '',
      ]
        .map(escapeCsvCell)
        .join(',')
    })

    const csvContent = '\uFEFF' + [header.join(','), ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `catat-utang-rekap-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (transactions.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2.5 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <History className="w-6 h-6" />
        </div>
        <p className="font-semibold text-slate-800">Belum Ada Riwayat</p>
        <p className="text-sm text-slate-500 max-w-xs mx-auto">
          Semua catatan utang dan cicilan pelanggan akan otomatis tercatat di sini.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Filter Periode & Ekspor CSV */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {PERIOD_FILTERS.map((f) => {
            const active = period === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setPeriod(f.id)
                  setVisibleCount(PAGE_SIZE)
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredTransactions.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/80 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-teal-700" />
          Ekspor CSV
        </button>
      </div>

      {/* Ringkasan Periode */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Total Utang
          </p>
          <p className="text-base font-extrabold text-rose-600 tabular-nums mt-0.5">
            +{formatRupiah(totalDebt)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Total Bayar
          </p>
          <p className="text-base font-extrabold text-emerald-600 tabular-nums mt-0.5">
            -{formatRupiah(totalPayment)}
          </p>
        </div>
      </div>

      {filteredTransactions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500 shadow-xs">
          Tidak ada transaksi pada periode ini.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-xs">
          {visibleTransactions.map((tx) => {
            const isDebt = tx.type === 'debt'
            const customer = customerMap[tx.customer_id]

            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => customer && onSelectCustomer(customer.id)}
                className="w-full text-left p-4 hover:bg-slate-50/90 active:bg-slate-100 transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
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
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {customer?.name || 'Pelanggan'}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      <span
                        className={
                          isDebt ? 'text-rose-600 font-medium' : 'text-emerald-600 font-medium'
                        }
                      >
                        {isDebt ? 'Utang' : 'Bayar'}
                      </span>
                      {tx.note ? ` • ${tx.note}` : ''}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {formatDate(tx.created_at)}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-sm font-bold tabular-nums shrink-0 ${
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
      )}

      {filteredTransactions.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
          className="w-full py-2.5 rounded-xl bg-white border border-slate-200/80 text-sm font-semibold text-teal-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Muat lebih banyak ({filteredTransactions.length - visibleCount} tersisa)
        </button>
      )}
    </div>
  )
}
