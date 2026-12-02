import React, { createContext, useCallback, useContext, useState, useEffect } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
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

  const totalItems = items.reduce((s, i) => s + i.quantity, 0)
  const totalPrice = items.reduce((s, i) => s + i.product.price * i.quantity, 0)

  useEffect(() => {
    loadCart()
  }, [user])

  const loadCart = async () => {
    if (user) {
      // Merge guest cart into server cart on login
      const raw = await AsyncStorage.getItem(CART_KEY)
      if (raw) {
        try {
          const guestItems: CartItem[] = JSON.parse(raw)
          for (const item of guestItems) {
            await supabase.from('cart_items').upsert(
              { user_id: user.id, product_id: item.product_id, quantity: item.quantity },
              { onConflict: 'user_id,product_id' }
            )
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
    }
  }

  const saveLocal = async (newItems: CartItem[]) => {
    await AsyncStorage.setItem(CART_KEY, JSON.stringify(newItems))
  }

  // Sinkron otomatis berkala dengan web/device lain (akun yang sama)
  const refreshFromServer = useCallback(async () => {
    if (!user) return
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
  }, [user])

  useEffect(() => {
    if (!user) return
    const t = setInterval(refreshFromServer, 15000)
    return () => clearInterval(t)
  }, [user, refreshFromServer])

  const addItem = async (product: Product, qty = 1) => {
    let newItems: CartItem[]
    const existing = items.find(i => i.product_id === product.id)
    if (existing) {
      newItems = items.map(i =>
        i.product_id === product.id ? { ...i, quantity: i.quantity + qty } : i
      )
    } else {
      newItems = [...items, { product_id: product.id, quantity: qty, product }]
    }
    setItems(newItems)
    if (user) {
      const cur = newItems.find(i => i.product_id === product.id)
      await supabase.from('cart_items').upsert(
        { user_id: user.id, product_id: product.id, quantity: cur?.quantity ?? qty },
        { onConflict: 'user_id,product_id' }
      )
    } else {
      await saveLocal(newItems)
    }
  }

  const removeItem = async (productId: string) => {
    const newItems = items.filter(i => i.product_id !== productId)
    setItems(newItems)
    if (user) {
      await supabase.from('cart_items').delete().eq('user_id', user.id).eq('product_id', productId)
    } else {
      await saveLocal(newItems)
    }
  }

  const updateQuantity = async (productId: string, qty: number) => {
    if (qty <= 0) return removeItem(productId)
    const newItems = items.map(i => i.product_id === productId ? { ...i, quantity: qty } : i)
    setItems(newItems)
    if (user) {
      await supabase.from('cart_items').update({ quantity: qty }).eq('user_id', user.id).eq('product_id', productId)
    } else {
      await saveLocal(newItems)
    }
  }

  const clearCart = async () => {
    setItems([])
    if (user) {
      await supabase.from('cart_items').delete().eq('user_id', user.id)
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
