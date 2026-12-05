import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  BookOpen,
  LogOut,
  Plus,
  Search,
  Users,
  History,
  ChevronRight,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import { formatRupiah } from './lib/format'
import SetupGuide from './components/SetupGuide'
import AuthPage from './components/AuthPage'
import CustomerModal from './components/CustomerModal'
import TransactionModal from './components/TransactionModal'
import CustomerDetail from './components/CustomerDetail'
import HistoryTab from './components/HistoryTab'

export default function App() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [customers, setCustomers] = useState([])
  const [transactions, setTransactions] = useState([])
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState('')

  const [activeTab, setActiveTab] = useState('customers') // 'customers' | 'history'
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCustomerId, setSelectedCustomerId] = useState(null)

  const [customerModalOpen, setCustomerModalOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [txModal, setTxModal] = useState({ open: false, type: 'debt', editingTx: null })

  // Cek sesi login Supabase
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession)
      setAuthLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      if (!newSession) {
        setCustomers([])
        setTransactions([])
        setSelectedCustomerId(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // Ambil data pelanggan & transaksi dari Supabase
  const fetchData = useCallback(async () => {
    if (!session?.user) return
    setDataLoading(true)
    setDataError('')

    try {
      const [custRes, txRes] = await Promise.all([
        supabase
          .from('customers')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('transactions')
          .select('*')
          .order('created_at', { ascending: false }),
      ])

      if (custRes.error) throw custRes.error
      if (txRes.error) throw txRes.error

      setCustomers(custRes.data || [])
      setTransactions(txRes.data || [])
    } catch (err) {
      setDataError(
        err?.message || 'Gagal memuat data. Pastikan tabel di Supabase sudah dibuat.'
      )
    } finally {
      setDataLoading(false)
    }
  }, [session?.user])

  useEffect(() => {
    if (session?.user) {
      fetchData()
    }
  }, [session?.user, fetchData])

  // Hitung sisa utang per pelanggan dan total piutang warung
  const { debtByCustomer, totalPiutang, activeDebtorsCount } = useMemo(() => {
    const map = {}
    for (const c of customers) {
      map[c.id] = 0
    }
    for (const tx of transactions) {
      if (map[tx.customer_id] === undefined) map[tx.customer_id] = 0
      if (tx.type === 'debt') {
        map[tx.customer_id] += Number(tx.amount) || 0
      } else if (tx.type === 'payment') {
        map[tx.customer_id] -= Number(tx.amount) || 0
      }
    }

    let total = 0
    let count = 0
    for (const val of Object.values(map)) {
      if (val > 0) {
        total += val
        count += 1
      }
    }

    return { debtByCustomer: map, totalPiutang: total, activeDebtorsCount: count }
  }, [customers, transactions])

  const customerMap = useMemo(() => {
    const map = {}
    for (const c of customers) {
      map[c.id] = c
    }
    return map
  }, [customers])

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = q
      ? customers.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            (c.phone && c.phone.toLowerCase().includes(q))
        )
      : [...customers]

    // Urutkan: yang masih punya utang terbesar di atas
    list.sort((a, b) => {
      const debtA = debtByCustomer[a.id] || 0
      const debtB = debtByCustomer[b.id] || 0
      if (debtB !== debtA) return debtB - debtA
      return a.name.localeCompare(b.name, 'id')
    })

    return list
  }, [customers, searchQuery, debtByCustomer])

  const selectedCustomer = selectedCustomerId ? customerMap[selectedCustomerId] : null
  const selectedCustomerTransactions = useMemo(() => {
    if (!selectedCustomerId) return []
    return transactions.filter((tx) => tx.customer_id === selectedCustomerId)
  }, [transactions, selectedCustomerId])

  // Simpan pelanggan baru atau perubahan pelanggan
  async function handleSaveCustomer({ name, phone }) {
    if (editingCustomer) {
      const { data, error } = await supabase
        .from('customers')
        .update({ name, phone })
        .eq('id', editingCustomer.id)
        .select()
        .single()

      if (error) throw error
      setCustomers((prev) => prev.map((c) => (c.id === data.id ? data : c)))
    } else {
      const { data, error } = await supabase
        .from('customers')
        .insert({
          user_id: session.user.id,
          name,
          phone,
        })
        .select()
        .single()

      if (error) throw error
      setCustomers((prev) => [data, ...prev])
    }
  }

  async function handleDeleteCustomer(customerId) {
    const { error } = await supabase.from('customers').delete().eq('id', customerId)
    if (error) {
      alert('Gagal menghapus pelanggan: ' + error.message)
      return
    }
    setCustomers((prev) => prev.filter((c) => c.id !== customerId))
    setTransactions((prev) => prev.filter((tx) => tx.customer_id !== customerId))
    setSelectedCustomerId(null)
  }

  // Simpan transaksi baru atau perubahan transaksi (utang / pembayaran)
  async function handleSaveTransaction({ type, amount, note }) {
    if (!selectedCustomer) return

    if (txModal.editingTx) {
      const { data, error } = await supabase
        .from('transactions')
        .update({ amount, note })
        .eq('id', txModal.editingTx.id)
        .select()
        .single()

      if (error) throw error
      setTransactions((prev) => prev.map((tx) => (tx.id === data.id ? data : tx)))
      return
    }

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: session.user.id,
        customer_id: selectedCustomer.id,
        type,
        amount,
        note,
      })
      .select()
      .single()

    if (error) throw error
    setTransactions((prev) => [data, ...prev])
  }

  async function handleDeleteTransaction(txId) {
    const { error } = await supabase.from('transactions').delete().eq('id', txId)
    if (error) {
      alert('Gagal menghapus catatan: ' + error.message)
      return
    }
    setTransactions((prev) => prev.filter((tx) => tx.id !== txId))
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  if (!isSupabaseConfigured) {
    return <SetupGuide />
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-teal-700 animate-spin" />
      </div>
    )
  }

  if (!session) {
    return <AuthPage />
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      {/* Header Atas */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelectedCustomerId(null)}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-lg">CatatUtang</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchData}
              disabled={dataLoading}
              className="p-2 rounded-xl text-slate-500 hover:text-teal-700 hover:bg-slate-100 cursor-pointer"
              title="Muat ulang data"
              aria-label="Muat ulang data"
            >
              <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
              title="Keluar akun"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {dataError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3.5">
            {dataError}
          </div>
        )}

        {selectedCustomer ? (
          <CustomerDetail
            customer={selectedCustomer}
            transactions={selectedCustomerTransactions}
            remainingDebt={debtByCustomer[selectedCustomer.id] || 0}
            onBack={() => setSelectedCustomerId(null)}
            onEditCustomer={() => {
              setEditingCustomer(selectedCustomer)
              setCustomerModalOpen(true)
            }}
            onDeleteCustomer={handleDeleteCustomer}
            onOpenTransaction={(type) =>
              setTxModal({ open: true, type, editingTx: null })
            }
            onEditTransaction={(tx) =>
              setTxModal({ open: true, type: tx.type, editingTx: tx })
            }
            onDeleteTransaction={handleDeleteTransaction}
          />
        ) : (
          <>
            {/* Kartu Total Piutang Warung */}
            <div className="bg-gradient-to-br from-teal-700 to-teal-900 rounded-2xl p-5 text-white shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-teal-100">
                Total Piutang Warung
              </p>
              <p className="text-3xl font-extrabold mt-1">
                {formatRupiah(totalPiutang)}
              </p>
              <p className="text-xs text-teal-100 mt-2">
                {activeDebtorsCount > 0
                  ? `${activeDebtorsCount} pelanggan masih punya kasbon`
                  : 'Semua pelanggan sudah lunas'}
              </p>
            </div>

            {/* Tab Navigasi: Pelanggan vs Riwayat */}
            <div className="grid grid-cols-2 bg-slate-200/70 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('customers')}
                className={`py-2 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  activeTab === 'customers'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-4 h-4" />
                Pelanggan ({customers.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`py-2 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <History className="w-4 h-4" />
                Riwayat ({transactions.length})
              </button>
            </div>

            {activeTab === 'customers' ? (
              <div className="space-y-3">
                {/* Pencarian & Tombol Tambah Pelanggan */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nama pelanggan..."
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer(null)
                      setCustomerModalOpen(true)
                    }}
                    className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Pelanggan</span>
                  </button>
                </div>

                {/* Daftar Pelanggan */}
                {dataLoading && customers.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                    <Loader2 className="w-6 h-6 text-teal-700 animate-spin mx-auto" />
                    <p className="text-sm text-slate-500 mt-2">Memuat daftar pelanggan...</p>
                  </div>
                ) : filteredCustomers.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                    <Users className="w-10 h-10 text-slate-300 mx-auto" />
                    <p className="font-semibold text-slate-700">
                      {searchQuery ? 'Pelanggan tidak ditemukan' : 'Belum Ada Pelanggan'}
                    </p>
                    <p className="text-sm text-slate-500">
                      {searchQuery
                        ? 'Coba kata kunci nama lain.'
                        : 'Tekan tombol "+ Pelanggan" di atas untuk mulai mencatat kasbon.'}
                    </p>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-sm">
                    {filteredCustomers.map((c) => {
                      const debt = debtByCustomer[c.id] || 0
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCustomerId(c.id)}
                          className="w-full text-left p-4 hover:bg-slate-50 active:bg-slate-100 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {c.name}
                            </p>
                            <p className="text-xs text-slate-400 truncate mt-0.5">
                              {c.phone || 'Belum ada nomor WA'}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <p
                                className={`text-sm font-bold ${
                                  debt > 0 ? 'text-rose-600' : 'text-emerald-600'
                                }`}
                              >
                                {debt > 0 ? formatRupiah(debt) : 'Lunas'}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {debt > 0 ? 'Sisa utang' : 'Tidak ada utang'}
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-300" />
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            ) : (
              <HistoryTab
                transactions={transactions}
                customerMap={customerMap}
                onSelectCustomer={(id) => setSelectedCustomerId(id)}
              />
            )}
          </>
        )}
      </main>

      {/* Modal Tambah / Edit Pelanggan */}
      <CustomerModal
        isOpen={customerModalOpen}
        onClose={() => {
          setCustomerModalOpen(false)
          setEditingCustomer(null)
        }}
        onSave={handleSaveCustomer}
        initialData={editingCustomer}
      />

      {/* Modal Catat Utang / Catat Bayar */}
      <TransactionModal
        isOpen={txModal.open}
        type={txModal.type}
        customerName={selectedCustomer?.name || ''}
        remainingDebt={selectedCustomer ? debtByCustomer[selectedCustomer.id] || 0 : 0}
        initialData={txModal.editingTx}
        onClose={() => setTxModal((prev) => ({ ...prev, open: false, editingTx: null }))}
        onSave={handleSaveTransaction}
      />
    </div>
  )
}
