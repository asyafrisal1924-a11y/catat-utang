/**
 * Format angka menjadi format mata uang Rupiah, contoh: Rp 50.000
 */
export function formatRupiah(amount) {
  const num = Number(amount) || 0
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)
}

/**
 * Format tanggal ISO menjadi format Indonesia yang mudah dibaca.
 */
export function formatDate(isoString) {
  if (!isoString) return ''
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoString))
}

/**
 * Ubah nomor HP Indonesia (mis. 0812-3456-7890) menjadi format internasional 6281234567890
 */
export function normalizePhoneForWa(phone) {
  if (!phone) return ''
  const digits = phone.replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) {
    return '62' + digits.slice(1)
  }
  if (digits.startsWith('62')) {
    return digits
  }
  return '62' + digits
}

/**
 * Buat link wa.me untuk pengingat kasbon yang sopan.
 */
export function buildWaReminderUrl(customerName, phone, remainingDebt) {
  const normalizedPhone = normalizePhoneForWa(phone)
  if (!normalizedPhone) return ''

  const text = [
    `Halo Bapak/Ibu ${customerName},`,
    `Mohon izin mengingatkan, catatan kasbon di warung kami saat ini tersisa sebesar *${formatRupiah(remainingDebt)}*.`,
    `Terima kasih banyak atas perhatiannya.`,
  ].join('\n\n')

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(text)}`
}

/**
 * Ambil maksimal 2 huruf inisial dari nama pelanggan untuk avatar.
 */
export function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

