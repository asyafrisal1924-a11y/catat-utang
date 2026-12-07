import { useState } from 'react'
import { BookOpen, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'

/**
 * Halaman Login, Daftar Akun, Lupa Kata Sandi, dan Reset Kata Sandi pemilik warung.
 */
export default function AuthPage({
  onStartDemo,
  isPasswordRecovery = false,
  onPasswordResetComplete,
}) {
  const [mode, setMode] = useState(isPasswordRecovery ? 'reset' : 'login') // 'login' | 'register' | 'forgot' | 'reset'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const activeMode = isPasswordRecovery ? 'reset' : mode

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
    setInfo('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)

    try {
      if (activeMode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: window.location.origin }
        )
        if (resetError) throw resetError
        setInfo(
          'Link reset kata sandi telah dikirim ke email Anda. Silakan cek kotak masuk atau folder spam.'
        )
      } else if (activeMode === 'reset') {
        const { error: updateError } = await supabase.auth.updateUser({ password })
        if (updateError) throw updateError
        setPassword('')
        setInfo('Kata sandi berhasil diperbarui.')
        onPasswordResetComplete?.()
      } else if (activeMode === 'register') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        })
        if (signUpError) throw signUpError
        if (data?.user && !data?.session) {
          setInfo(
            'Akun berhasil dibuat! Silakan cek kotak masuk email Anda untuk konfirmasi, lalu masuk.'
          )
          setMode('login')
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInError) throw signInError
      }
    } catch (err) {
      const msg = err?.message || 'Terjadi kesalahan'
      if (msg.includes('Invalid login credentials')) {
        setError('Email atau kata sandi salah.')
      } else if (msg.includes('User already registered')) {
        setError('Email ini sudah terdaftar. Silakan masuk.')
      } else if (msg.includes('Password should be at least')) {
        setError('Kata sandi minimal 6 karakter.')
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/80 via-slate-50 to-slate-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm space-y-5">
        {/* Branding Header */}
        <div className="text-center space-y-2.5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white flex items-center justify-center shadow-lg shadow-teal-700/20">
            <BookOpen className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              CatatUtang
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Buku kasbon digital untuk warung &amp; UMKM
            </p>
          </div>
        </div>

        {/* Card Form */}
        <div className="bg-white rounded-3xl shadow-md shadow-slate-200/70 border border-slate-200/80 p-6 space-y-5">
          {/* Tab Masuk / Daftar (disembunyikan saat mode lupa/reset sandi) */}
          {activeMode === 'login' || activeMode === 'register' ? (
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                  activeMode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                  activeMode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Daftar Baru
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">
                {activeMode === 'forgot' ? 'Reset Kata Sandi' : 'Buat Kata Sandi Baru'}
              </h2>
              <p className="text-xs text-slate-500">
                {activeMode === 'forgot'
                  ? 'Masukkan email terdaftar Anda untuk menerima tautan reset kata sandi.'
                  : 'Masukkan kata sandi baru minimal 6 karakter untuk akun Anda.'}
              </p>
            </div>
          )}

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl p-3">
              {error}
            </div>
          )}

          {info && (
            <div className="bg-teal-50 border border-teal-200 text-teal-800 text-sm rounded-xl p-3">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {activeMode !== 'reset' && (
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="warung@contoh.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 transition-colors"
                />
              </div>
            )}

            {activeMode !== 'forgot' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                    {activeMode === 'reset' ? 'Kata Sandi Baru' : 'Kata Sandi'}
                  </label>
                  {activeMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline cursor-pointer"
                    >
                      Lupa kata sandi?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={
                      activeMode === 'register' || activeMode === 'reset'
                        ? 'new-password'
                        : 'current-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-700 hover:from-teal-700 hover:to-emerald-800 active:scale-[0.99] text-white font-semibold text-base shadow-sm shadow-teal-700/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {activeMode === 'forgot'
                ? 'Kirim Link Reset'
                : activeMode === 'reset'
                  ? 'Simpan Kata Sandi Baru'
                  : activeMode === 'register'
                    ? 'Buat Akun Sekarang'
                    : 'Masuk ke Buku Kasbon'}
            </button>

            {activeMode === 'forgot' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full py-2 text-sm font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Kembali ke halaman Masuk
              </button>
            )}
          </form>

          {onStartDemo && (activeMode === 'login' || activeMode === 'register') && (
            <div className="pt-2 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={onStartDemo}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-semibold text-sm transition-colors cursor-pointer"
              >
                Coba Mode Demo (Tanpa Daftar)
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          Data kasbon tersimpan aman &amp; pribadi untuk warung Anda
        </p>
      </div>
    </div>
  )
}
