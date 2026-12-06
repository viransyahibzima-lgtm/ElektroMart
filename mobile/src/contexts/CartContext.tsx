import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { AppState } from 'react-native'
import type { CartItem, Product } from '@/types/database'
import { supabase } from '@/lib/supabase'
import { useAuth } from './AuthContext'

interface CartContextType {
  items: CartItem[]
  totalItems: number
  totalPrice: number
  addItem: (product: Product, qty?: number) => Promise<void>
  removeItem: (productId: string) => Promise<void>
  updateQuantity: (productId: string, qty: number) => Promise<void>
  clearCart: () => Promise<void>
}

const CartContext = createContext<CartContextType>({} as CartContextType)
const CART_KEY = 'em_cart'

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const { user } = useAuth()
  const pendingMutations = useRef(0)

  const totalItems = items.reduce((s, i) => s + i.quantity, 0)
  const totalPrice = items.reduce((s, i) => s + i.product.price * i.quantity, 0)

  const loadCart = useCallback(async () => {
    if (user) {
      // Merge guest cart into server cart on login (jumlahkan, bukan timpa).
      const raw = await AsyncStorage.getItem(CART_KEY)
      if (raw) {
        try {
          const guestItems: CartItem[] = JSON.parse(raw)
          if (guestItems.length > 0) {
            const { data: existing } = await supabase
              .from('cart_items')
              .select('product_id, quantity')
              .eq('user_id', user.id)
            const serverQty = new Map<string, number>((existing ?? []).map((r: any) => [r.product_id, r.quantity]))
            const byProduct = new Map<string, CartItem>()
            for (const item of guestItems) {
              const prev = byProduct.get(item.product_id)
              byProduct.set(item.product_id, { ...item, quantity: (prev?.quantity ?? 0) + item.quantity })
            }
            for (const [productId, item] of byProduct.entries()) {
              const stockCap = typeof item.product?.stock === 'number' && item.product.stock >= 0 ? item.product.stock : Number.POSITIVE_INFINITY
              const merged = Math.min(stockCap, (serverQty.get(productId) ?? 0) + item.quantity)
              await supabase.from('cart_items').upsert(
                { user_id: user.id, product_id: productId, quantity: merged },
                { onConflict: 'user_id,product_id' }
              )
            }
          }
          await AsyncStorage.removeItem(CART_KEY)
        } catch {}
      }

      const { data } = await supabase
        .from('cart_items')
        .select('*, product:products(*)')
        .eq('user_id', user.id)

      if (data) {
        const mapped: CartItem[] = data
          .filter(i => i.product)
          .map(i => ({ product_id: i.product_id, quantity: i.quantity, product: i.product as Product }))
        setItems(mapped)
      }
    } else {
      const raw = await AsyncStorage.getItem(CART_KEY)
      if (raw) setItems(JSON.parse(raw))
      else setItems([])
    }
  }, [user])

  useEffect(() => {
    loadCart()
  }, [loadCart])

  const saveLocal = async (newItems: CartItem[]) => {
    await AsyncStorage.setItem(CART_KEY, JSON.stringify(newItems))
  }

  // Sinkron otomatis berkala dengan web/device lain (akun yang sama), tanpa menimpa saat mutasi lokal berjalan.
  const refreshFromServer = useCallback(async () => {
    if (!user || pendingMutations.current > 0) return
    const { data } = await supabase
      .from('cart_items')
      .select('*, product:products(*)')
      .eq('user_id', user.id)
    if (pendingMutations.current > 0) return
    if (data) {
      const mapped: CartItem[] = data
        .filter(i => i.product)
        .map(i => ({ product_id: i.product_id, quantity: i.quantity, product: i.product as Product }))
      setItems(mapped)
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    const t = setInterval(refreshFromServer, 30000)
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refreshFromServer() })
    return () => { clearInterval(t); sub.remove() }
  }, [user, refreshFromServer])

  const addItem = async (product: Product, qty = 1) => {
    if (qty <= 0) return
    const stockCap = typeof product.stock === 'number' && product.stock >= 0 ? product.stock : Number.POSITIVE_INFINITY
    let newItems: CartItem[]
    const existing = items.find(i => i.product_id === product.id)
    if (existing) {
      newItems = items.map(i =>
        i.product_id === product.id ? { ...i, quantity: Math.min(stockCap, i.quantity + qty) } : i
      )
    } else {
      newItems = [...items, { product_id: product.id, quantity: Math.min(stockCap, qty), product }]
    }
    setItems(newItems)
    if (user) {
      const cur = newItems.find(i => i.product_id === product.id)
      pendingMutations.current += 1
      try {
        await supabase.from('cart_items').upsert(
          { user_id: user.id, product_id: product.id, quantity: cur?.quantity ?? Math.min(stockCap, qty) },
          { onConflict: 'user_id,product_id' }
        )
      } finally {
        pendingMutations.current = Math.max(0, pendingMutations.current - 1)
      }
    } else {
      await saveLocal(newItems)
    }
  }

  const removeItem = async (productId: string) => {
    const newItems = items.filter(i => i.product_id !== productId)
    setItems(newItems)
    if (user) {
      pendingMutations.current += 1
      try {
        await supabase.from('cart_items').delete().eq('user_id', user.id).eq('product_id', productId)
      } finally {
        pendingMutations.current = Math.max(0, pendingMutations.current - 1)
      }
    } else {
      await saveLocal(newItems)
    }
  }

  const updateQuantity = async (productId: string, qty: number) => {
    if (qty <= 0) return removeItem(productId)
    const existing = items.find(i => i.product_id === productId)
    const stockCap = existing && typeof existing.product.stock === 'number' && existing.product.stock >= 0 ? existing.product.stock : Number.POSITIVE_INFINITY
    const nextQty = Math.min(stockCap, qty)
    const newItems = items.map(i => i.product_id === productId ? { ...i, quantity: nextQty } : i)
    setItems(newItems)
    if (user) {
      pendingMutations.current += 1
      try {
        await supabase.from('cart_items').update({ quantity: nextQty }).eq('user_id', user.id).eq('product_id', productId)
      } finally {
        pendingMutations.current = Math.max(0, pendingMutations.current - 1)
      }
    } else {
      await saveLocal(newItems)
    }
  }

  const clearCart = async () => {
    setItems([])
    if (user) {
      pendingMutations.current += 1
      try {
        await supabase.from('cart_items').delete().eq('user_id', user.id)
      } finally {
        pendingMutations.current = Math.max(0, pendingMutations.current - 1)
      }
    } else {
      await AsyncStorage.removeItem(CART_KEY)
    }
  }

  return (
    <CartContext.Provider value={{ items, totalItems, totalPrice, addItem, removeItem, updateQuantity, clearCart }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
