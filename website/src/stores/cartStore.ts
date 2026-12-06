'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product, GuestCartItem } from '@/types/database'
import { createClient } from '@/lib/supabase/client'

interface CartStore {
  items: GuestCartItem[]
  isLoading: boolean
  pendingMutations: number
  addItem: (product: Product, qty?: number) => Promise<void>
  removeItem: (productId: string) => Promise<void>
  updateQuantity: (productId: string, qty: number) => Promise<void>
  clearCart: () => Promise<void>
  loadCart: (userId?: string, opts?: { silent?: boolean; force?: boolean }) => Promise<void>
  mergeGuestCart: (userId: string) => Promise<void>
  totalItems: () => number
  totalPrice: () => number
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,
      pendingMutations: 0,

      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      totalPrice: () => get().items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),

      addItem: async (product, qty = 1) => {
        if (qty <= 0) return
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()

        // Batasi jumlah ke stok yang tersedia (stok di server tetap divalidasi ulang saat checkout).
        const stockCap = typeof product.stock === 'number' && product.stock >= 0 ? product.stock : Infinity

        set(state => {
          const existing = state.items.find(i => i.product_id === product.id)
          if (existing) {
            const nextQty = Math.min(stockCap, existing.quantity + qty)
            return {
              items: state.items.map(i =>
                i.product_id === product.id
                  ? { ...i, quantity: nextQty, product: { ...i.product, stock: product.stock } }
                  : i
              ),
            }
          }
          return {
            items: [...state.items, { product_id: product.id, quantity: Math.min(stockCap, qty), product }],
          }
        })

        if (user) {
          const current = get().items.find(i => i.product_id === product.id)
          set(s => ({ pendingMutations: s.pendingMutations + 1 }))
          try {
            await supabase.from('cart_items').upsert({
              user_id: user.id,
              product_id: product.id,
              quantity: current?.quantity ?? Math.min(stockCap, qty),
            }, { onConflict: 'user_id,product_id' })
          } finally {
            set(s => ({ pendingMutations: Math.max(0, s.pendingMutations - 1) }))
          }
        }
      },

      removeItem: async (productId) => {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()

        set(state => ({ items: state.items.filter(i => i.product_id !== productId) }))

        if (user) {
          set(s => ({ pendingMutations: s.pendingMutations + 1 }))
          try {
            await supabase
              .from('cart_items')
              .delete()
              .eq('user_id', user.id)
              .eq('product_id', productId)
          } finally {
            set(s => ({ pendingMutations: Math.max(0, s.pendingMutations - 1) }))
          }
        }
      },

      updateQuantity: async (productId, qty) => {
        if (qty <= 0) {
          return get().removeItem(productId)
        }

        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()

        // Batasi ke stok yang tersedia.
        const item = get().items.find(i => i.product_id === productId)
        const stockCap = item && typeof item.product.stock === 'number' && item.product.stock >= 0 ? item.product.stock : Infinity
        const nextQty = Math.min(stockCap, qty)

        set(state => ({
          items: state.items.map(i =>
            i.product_id === productId ? { ...i, quantity: nextQty } : i
          ),
        }))

        if (user) {
          set(s => ({ pendingMutations: s.pendingMutations + 1 }))
          try {
            await supabase
              .from('cart_items')
              .update({ quantity: nextQty })
              .eq('user_id', user.id)
              .eq('product_id', productId)
          } finally {
            set(s => ({ pendingMutations: Math.max(0, s.pendingMutations - 1) }))
          }
        }
      },

      clearCart: async () => {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()

        set({ items: [] })

        if (user) {
          set(s => ({ pendingMutations: s.pendingMutations + 1 }))
          try {
            await supabase.from('cart_items').delete().eq('user_id', user.id)
          } finally {
            set(s => ({ pendingMutations: Math.max(0, s.pendingMutations - 1) }))
          }
        }
      },

      loadCart: async (userId, opts) => {
        if (!userId) return
        if (!opts?.force && get().pendingMutations > 0) {
          if (!opts?.silent) set({ isLoading: false })
          return
        }
        if (!opts?.silent) set({ isLoading: true })
        const supabase = createClient()

        const { data } = await supabase
          .from('cart_items')
          .select('*, product:products(*)')
          .eq('user_id', userId)

        if (data) {
          if (!opts?.force && get().pendingMutations > 0) {
            if (!opts?.silent) set({ isLoading: false })
            return
          }
          const items: GuestCartItem[] = data
            .filter(i => i.product)
            .map(i => ({
              product_id: i.product_id,
              quantity: i.quantity,
              product: i.product as Product,
            }))
          set({ items, isLoading: false })
        } else {
          set({ isLoading: false })
        }
      },

      mergeGuestCart: async (userId) => {
        const supabase = createClient()
        const guest = get().items.filter(i => i.quantity > 0)

        if (guest.length === 0) {
          await get().loadCart(userId)
          return
        }

        // Snapshot lalu kosongkan local agar tidak dihitung dua kali (merge hanya sekali).
        set({ items: [] })

        const { data: existing } = await supabase
          .from('cart_items')
          .select('product_id, quantity')
          .eq('user_id', userId)

        const serverQty = new Map<string, number>(
          (existing ?? []).map((r: { product_id: string; quantity: number }) => [r.product_id, r.quantity])
        )

        // Gabungkan baris duplikat dari keranjang tamu.
        const byProduct = new Map<string, { quantity: number; product: Product }>()
        for (const i of guest) {
          const prev = byProduct.get(i.product_id)
          byProduct.set(i.product_id, { quantity: (prev?.quantity ?? 0) + i.quantity, product: i.product })
        }

        const entries = Array.from(byProduct.entries())
        for (const [productId, v] of entries) {
          const stock = typeof v.product.stock === 'number' && v.product.stock >= 0 ? v.product.stock : Infinity
          // Jumlahkan keranjang tamu + keranjang server, dibatasi stok.
          const merged = Math.min(stock, (serverQty.get(productId) ?? 0) + v.quantity)
          await supabase.from('cart_items').upsert({
            user_id: userId,
            product_id: productId,
            quantity: merged,
          }, { onConflict: 'user_id,product_id' })
        }

        await get().loadCart(userId)
      },
    }),
    { name: 'em_cart' }
  )
)
