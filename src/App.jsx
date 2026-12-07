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
  Wallet,
} from 'lucide-react'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import { formatRupiah, getInitials } from './lib/format'
import SetupGuide from './components/SetupGuide'
import AuthPage from './components/AuthPage'
import CustomerModal from './components/CustomerModal'
import TransactionModal from './components/TransactionModal'
import CustomerDetail from './components/CustomerDetail'
import HistoryTab from './components/HistoryTab'

const CARD_THEMES = [
  {
    id: 'teal',
    label: 'Teal Segar',
    gradient: 'from-teal-700 via-teal-800 to-emerald-900',
    dot: 'bg-teal-500',
    shadow: 'shadow-teal-900/15',
  },
  {
    id: 'blue',
    label: 'Biru Laut',
    gradient: 'from-blue-600 via-blue-700 to-indigo-900',
    dot: 'bg-blue-500',
    shadow: 'shadow-blue-900/15',
  },
  {
    id: 'violet',
    label: 'Ungu Elegan',
    gradient: 'from-violet-600 via-purple-700 to-indigo-900',
    dot: 'bg-violet-500',
    shadow: 'shadow-purple-900/15',
  },
  {
    id: 'sunset',
    label: 'Oranye Hangat',
    gradient: 'from-amber-600 via-orange-600 to-rose-700',
    dot: 'bg-orange-500',
    shadow: 'shadow-orange-900/15',
  },
  {
    id: 'dark',
    label: 'Gelap Minimalis',
    gradient: 'from-slate-800 via-slate-900 to-zinc-950',
    dot: 'bg-slate-700',
    shadow: 'shadow-slate-900/20',
  },
]

const DEMO_CUSTOMERS = [
  {
    id: 'demo-cust-1',
    name: 'Bu Siti (RT 03)',
    phone: '081234567890',
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'demo-cust-2',
    name: 'Pak Budi Bengkel',
    phone: '085612345678',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'demo-cust-3',
    name: 'Mas Agus',
    phone: '',
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
]

const DEMO_TRANSACTIONS = [
  {
    id: 'demo-tx-1',
    customer_id: 'demo-cust-1',
    type: 'debt',
    amount: 45000,
    note: 'Beras 3kg & minyak goreng',
    created_at: new Date(Date.now() - 3600000 * 20).toISOString(),
  },
  {
    id: 'demo-tx-2',
    customer_id: 'demo-cust-1',
    type: 'payment',
    amount: 20000,
    note: 'Cicil sebagian',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
  {
    id: 'demo-tx-3',
    customer_id: 'demo-cust-2',
    type: 'debt',
    amount: 32000,
    note: 'Kopi, gula, rokok',
    created_at: new Date(Date.now() - 3600000 * 10).toISOString(),
  },
]

export default function App() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)
  const [isDemoMode, setIsDemoMode] = useState(false)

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
  const [cardThemeId, setCardThemeId] = useState(
    () => localStorage.getItem('catatutang_card_theme') || 'teal'
  )

  const activeCardTheme =
    CARD_THEMES.find((t) => t.id === cardThemeId) || CARD_THEMES[0]

  function handleSelectCardTheme(themeId) {
    setCardThemeId(themeId)
    localStorage.setItem('catatutang_card_theme', themeId)
  }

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
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true)
      }
      setSession(newSession)
      if (!newSession) {
        setIsPasswordRecovery(false)
        setCustomers([])
        setTransactions([])
        setSelectedCustomerId(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // Ambil data pelanggan & transaksi dari Supabase
  const fetchData = useCallback(async () => {
    if (isDemoMode || !session?.user) return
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
    if (session?.user && !isDemoMode) {
      fetchData()
    }
  }, [session?.user, isDemoMode, fetchData])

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

  function handleStartDemo() {
    setIsDemoMode(true)
    setCustomers(DEMO_CUSTOMERS)
    setTransactions(DEMO_TRANSACTIONS)
    setSelectedCustomerId(null)
    setDataError('')
  }

  function handleExitDemo() {
    setIsDemoMode(false)
    setCustomers([])
    setTransactions([])
    setSelectedCustomerId(null)
  }

  // Simpan pelanggan baru atau perubahan pelanggan
  async function handleSaveCustomer({ name, phone }) {
    if (isDemoMode) {
      if (editingCustomer) {
        setCustomers((prev) =>
          prev.map((c) => (c.id === editingCustomer.id ? { ...c, name, phone } : c))
        )
      } else {
        const newCust = {
          id: `demo-cust-${Date.now()}`,
          name,
          phone,
          created_at: new Date().toISOString(),
        }
        setCustomers((prev) => [newCust, ...prev])
      }
      return
    }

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
    if (isDemoMode) {
      setCustomers((prev) => prev.filter((c) => c.id !== customerId))
      setTransactions((prev) => prev.filter((tx) => tx.customer_id !== customerId))
      setSelectedCustomerId(null)
      return
    }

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

    if (isDemoMode) {
      if (txModal.editingTx) {
        setTransactions((prev) =>
          prev.map((tx) =>
            tx.id === txModal.editingTx.id ? { ...tx, amount, note } : tx
          )
        )
      } else {
        const newTx = {
          id: `demo-tx-${Date.now()}`,
          customer_id: selectedCustomer.id,
          type,
          amount,
          note,
          created_at: new Date().toISOString(),
        }
        setTransactions((prev) => [newTx, ...prev])
      }
      return
    }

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
    if (isDemoMode) {
      setTransactions((prev) => prev.filter((tx) => tx.id !== txId))
      return
    }

    const { error } = await supabase.from('transactions').delete().eq('id', txId)
    if (error) {
      alert('Gagal menghapus catatan: ' + error.message)
      return
    }
    setTransactions((prev) => prev.filter((tx) => tx.id !== txId))
  }

  async function handleLogout() {
    if (isDemoMode) {
      handleExitDemo()
      return
    }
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

  if ((!session && !isDemoMode) || isPasswordRecovery) {
    return (
      <AuthPage
        onStartDemo={handleStartDemo}
        isPasswordRecovery={isPasswordRecovery}
        onPasswordResetComplete={() => setIsPasswordRecovery(false)}
      />
    )
  }

  return (
    <div className="min-h-screen bg-slate-100/70 pb-12">
      {/* Header Atas */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelectedCustomerId(null)}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white flex items-center justify-center shadow-xs">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-extrabold tracking-tight text-slate-900 text-lg">
              CatatUtang
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={fetchData}
              disabled={dataLoading}
              className="p-2 rounded-xl text-slate-500 hover:text-teal-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Muat ulang data"
              aria-label="Muat ulang data"
            >
              <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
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
        {isDemoMode && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span>
              <strong>Mode Demo:</strong> Data hanya tersimpan sementara di browser.
            </span>
            <button
              type="button"
              onClick={handleExitDemo}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-900 text-white text-xs font-semibold hover:bg-amber-800 cursor-pointer"
            >
              Masuk / Daftar
            </button>
          </div>
        )}

        {dataError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl p-3.5">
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
            <div
              className={`relative overflow-hidden bg-gradient-to-br ${activeCardTheme.gradient} rounded-3xl p-5 sm:p-6 text-white shadow-md ${activeCardTheme.shadow} transition-colors duration-300`}
            >
              <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
              <div className="absolute right-10 -bottom-10 w-24 h-24 rounded-full bg-white/5 pointer-events-none" />

              <div className="relative space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/85">
                    <Wallet className="w-3.5 h-3.5" />
                    Total Piutang Warung
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-medium text-white backdrop-blur-xs">
                    {customers.length} Pelanggan
                  </span>
                </div>

                <p className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums">
                  {formatRupiah(totalPiutang)}
                </p>

                <div className="pt-1 flex flex-wrap items-center justify-between gap-3 text-xs text-white/90">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/15">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        activeDebtorsCount > 0 ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}
                    />
                    {activeDebtorsCount > 0
                      ? `${activeDebtorsCount} pelanggan masih kasbon`
                      : 'Semua pelanggan sudah lunas'}
                  </span>

                  {/* Pilihan Warna Kartu */}
                  <div
                    className="flex items-center gap-1.5 bg-black/15 px-2 py-1 rounded-full"
                    aria-label="Pilih warna kartu"
                  >
                    {CARD_THEMES.map((theme) => {
                      const isSelected = theme.id === activeCardTheme.id
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => handleSelectCardTheme(theme.id)}
                          title={theme.label}
                          aria-label={`Pilih warna ${theme.label}`}
                          className={`w-4 h-4 rounded-full ${theme.dot} transition-transform cursor-pointer ${
                            isSelected
                              ? 'ring-2 ring-white scale-110'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Tab Navigasi: Pelanggan vs Riwayat */}
            <div className="grid grid-cols-2 bg-slate-200/80 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setActiveTab('customers')}
                className={`py-2.5 px-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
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
                className={`py-2.5 px-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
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
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-slate-200/80 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer(null)
                      setCustomerModalOpen(true)
                    }}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-700 hover:from-teal-700 hover:to-emerald-800 active:scale-[0.98] text-white font-semibold text-sm flex items-center gap-1.5 shrink-0 shadow-sm shadow-teal-700/20 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Pelanggan</span>
                  </button>
                </div>

                {/* Daftar Pelanggan */}
                {dataLoading && customers.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center shadow-xs">
                    <Loader2 className="w-6 h-6 text-teal-700 animate-spin mx-auto" />
                    <p className="text-sm text-slate-500 mt-2">Memuat daftar pelanggan...</p>
                  </div>
                ) : filteredCustomers.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2.5 shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Users className="w-6 h-6" />
                    </div>
                    <p className="font-semibold text-slate-800">
                      {searchQuery ? 'Pelanggan tidak ditemukan' : 'Belum Ada Pelanggan'}
                    </p>
                    <p className="text-sm text-slate-500 max-w-xs mx-auto">
                      {searchQuery
                        ? 'Coba kata kunci nama lain.'
                        : 'Tekan tombol "+ Pelanggan" di atas untuk mulai mencatat kasbon.'}
                    </p>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-xs">
                    {filteredCustomers.map((c) => {
                      const debt = debtByCustomer[c.id] || 0
                      const hasDebt = debt > 0
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCustomerId(c.id)}
                          className="w-full text-left p-4 hover:bg-slate-50/90 active:bg-slate-100 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                                hasDebt
                                  ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70'
                                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70'
                              }`}
                            >
                              {getInitials(c.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">
                                {c.name}
                              </p>
                              <p className="text-xs text-slate-400 truncate mt-0.5">
                                {c.phone || 'Belum ada nomor WA'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              {hasDebt ? (
                                <>
                                  <p className="text-sm font-bold tabular-nums text-rose-600">
                                    {formatRupiah(debt)}
                                  </p>
                                  <p className="text-[11px] text-slate-400">Sisa utang</p>
                                </>
                              ) : (
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-semibold">
                                  Lunas
                                </span>
                              )}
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
