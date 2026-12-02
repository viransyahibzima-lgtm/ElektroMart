'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product, GuestCartItem } from '@/types/database'
import { createClient } from '@/lib/supabase/client'

interface CartStore {
  items: GuestCartItem[]
  isLoading: boolean
  addItem: (product: Product, qty?: number) => Promise<void>
  removeItem: (productId: string) => Promise<void>
  updateQuantity: (productId: string, qty: number) => Promise<void>
  clearCart: () => Promise<void>
  loadCart: (userId?: string) => Promise<void>
  mergeGuestCart: (userId: string) => Promise<void>
  totalItems: () => number
  totalPrice: () => number
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,

      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      totalPrice: () => get().items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),

      addItem: async (product, qty = 1) => {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()

        set(state => {
          const existing = state.items.find(i => i.product_id === product.id)
          if (existing) {
            return {
              items: state.items.map(i =>
                i.product_id === product.id
                  ? { ...i, quantity: i.quantity + qty }
                  : i
              ),
            }
          }
          return {
            items: [...state.items, { product_id: product.id, quantity: qty, product }],
          }
        })

        if (user) {
          const current = get().items.find(i => i.product_id === product.id)
          await supabase.from('cart_items').upsert({
            user_id: user.id,
            product_id: product.id,
            quantity: current?.quantity ?? qty,
          }, { onConflict: 'user_id,product_id' })
        }
      },

      removeItem: async (productId) => {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()

        set(state => ({ items: state.items.filter(i => i.product_id !== productId) }))

        if (user) {
          await supabase
            .from('cart_items')
            .delete()
            .eq('user_id', user.id)
            .eq('product_id', productId)
        }
      },

      updateQuantity: async (productId, qty) => {
        if (qty <= 0) {
          return get().removeItem(productId)
        }

        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()

        set(state => ({
          items: state.items.map(i =>
            i.product_id === productId ? { ...i, quantity: qty } : i
          ),
        }))

        if (user) {
          await supabase
            .from('cart_items')
            .update({ quantity: qty })
            .eq('user_id', user.id)
            .eq('product_id', productId)
        }
      },

      clearCart: async () => {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()

        set({ items: [] })

        if (user) {
          await supabase.from('cart_items').delete().eq('user_id', user.id)
        }
      },

      loadCart: async (userId) => {
        if (!userId) return
        set({ isLoading: true })
        const supabase = createClient()

        const { data } = await supabase
          .from('cart_items')
          .select('*, product:products(*)')
          .eq('user_id', userId)

        if (data) {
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
        const { items } = get()

        for (const item of items) {
          await supabase.from('cart_items').upsert({
            user_id: userId,
            product_id: item.product_id,
            quantity: item.quantity,
          }, { onConflict: 'user_id,product_id' })
        }

        await get().loadCart(userId)
      },
    }),
    { name: 'em_cart' }
  )
)
