import { Database, KeyRound, FileCode2 } from 'lucide-react'

/**
 * Ditampilkan jika file .env belum diisi kunci Supabase.
 */
export default function SetupGuide() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">CatatUtang</h1>
            <p className="text-sm text-slate-500">Koneksi Supabase belum diatur</p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900 space-y-2">
          <p className="font-semibold">Langkah singkat agar aplikasi bisa jalan:</p>
          <ol className="list-decimal list-inside space-y-1.5 text-amber-800">
            <li>Buka proyek Anda di <strong>supabase.com</strong>.</li>
            <li>Buka menu <strong>SQL Editor</strong>, lalu jalankan isi file <code className="bg-amber-100 px-1 rounded">supabase_setup.sql</code>.</li>
            <li>Buka menu <strong>Project Settings &rarr; API</strong>, salin <strong>Project URL</strong> dan <strong>anon public key</strong>.</li>
            <li>Buat file <code className="bg-amber-100 px-1 rounded">.env</code> di folder proyek dan isi kedua kunci tersebut.</li>
          </ol>
        </div>

        <div className="space-y-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-teal-700 shrink-0" />
            <span>Contoh format ada di file <code>.env.example</code></span>
          </div>
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span>Setelah disimpan, muat ulang halaman ini.</span>
          </div>
        </div>
      </div>
    </div>
  )
}
