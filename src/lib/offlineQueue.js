const CACHE_PREFIX = 'catatutang_cache_'
const QUEUE_PREFIX = 'catatutang_queue_'

export function isNetworkError(err) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true
  const msg = String(err?.message || '').toLowerCase()
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed')
  )
}

export function loadCache(userId) {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${userId}`)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function saveCache(userId, customers, transactions) {
  try {
    localStorage.setItem(
      `${CACHE_PREFIX}${userId}`,
      JSON.stringify({ customers, transactions, updatedAt: Date.now() })
    )
  } catch {
    // Abaikan jika kuota localStorage penuh
  }
}

export function loadQueue(userId) {
  try {
    const raw = localStorage.getItem(`${QUEUE_PREFIX}${userId}`)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function saveQueue(userId, queue) {
  try {
    localStorage.setItem(`${QUEUE_PREFIX}${userId}`, JSON.stringify(queue))
  } catch {
    // Abaikan jika kuota localStorage penuh
  }
}

export function enqueueAction(userId, action) {
  const queue = loadQueue(userId)
  queue.push(action)
  saveQueue(userId, queue)
  return queue.length
}

/**
 * Mengirim ulang antrean perubahan offline ke Supabase secara berurutan.
 * Memetakan ID sementara pelanggan/transaksi ke ID asli dari database.
 */
export async function flushOfflineQueue(userId, supabase) {
  const queue = loadQueue(userId)
  if (queue.length === 0) return { synced: 0, remaining: 0 }

  const idMap = {}
  const remaining = []
  let synced = 0

  for (let i = 0; i < queue.length; i += 1) {
    const item = queue[i]
    try {
      if (item.kind === 'create_customer') {
        const { data, error } = await supabase
          .from('customers')
          .insert({
            user_id: userId,
            name: item.payload.name,
            phone: item.payload.phone,
          })
          .select()
          .single()
        if (error) throw error
        idMap[item.tempId] = data.id
        synced += 1
      } else if (item.kind === 'update_customer') {
        const targetId = idMap[item.id] || item.id
        const { error } = await supabase
          .from('customers')
          .update(item.payload)
          .eq('id', targetId)
        if (error) throw error
        synced += 1
      } else if (item.kind === 'delete_customer') {
        const targetId = idMap[item.id] || item.id
        if (!String(targetId).startsWith('offline-')) {
          const { error } = await supabase.from('customers').delete().eq('id', targetId)
          if (error) throw error
        }
        synced += 1
      } else if (item.kind === 'create_transaction') {
        const customerId = idMap[item.payload.customer_id] || item.payload.customer_id
        const { data, error } = await supabase
          .from('transactions')
          .insert({
            user_id: userId,
            customer_id: customerId,
            type: item.payload.type,
            amount: item.payload.amount,
            note: item.payload.note,
          })
          .select()
          .single()
        if (error) throw error
        idMap[item.tempId] = data.id
        synced += 1
      } else if (item.kind === 'update_transaction') {
        const targetId = idMap[item.id] || item.id
        const { error } = await supabase
          .from('transactions')
          .update(item.payload)
          .eq('id', targetId)
        if (error) throw error
        synced += 1
      } else if (item.kind === 'delete_transaction') {
        const targetId = idMap[item.id] || item.id
        if (!String(targetId).startsWith('offline-')) {
          const { error } = await supabase.from('transactions').delete().eq('id', targetId)
          if (error) throw error
        }
        synced += 1
      }
    } catch (err) {
      if (isNetworkError(err)) {
        remaining.push(...queue.slice(i))
        break
      }
      // Jika error non-jaringan (misal data sudah dihapus), lanjutkan item berikutnya
    }
  }

  saveQueue(userId, remaining)
  return { synced, remaining: remaining.length }
}
