export type UserRole = 'customer' | 'admin'
export type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled'

export interface Profile {
  id: string
  full_name: string | null
  avatar_url: string | null
  phone: string | null
  address: string | null
  role: UserRole
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  image_url: string | null
  created_at: string
}

export interface Product {
  id: string
  category_id: string | null
  name: string
  slug: string
  description: string | null
  price: number
  original_price: number | null
  stock: number
  images: string[]
  specifications: Record<string, string>
  brand: string | null
  sku: string | null
  is_featured: boolean
  is_active: boolean
  rating: number
  review_count: number
  created_at: string
  updated_at: string
  category?: Category
}

export interface CartItem {
  product_id: string
  quantity: number
  product: Product
}

export interface Order {
  id: string
  user_id: string
  status: OrderStatus
  total_amount: number
  shipping_name: string
  shipping_phone: string
  shipping_address: string
  shipping_city: string
  shipping_postal: string | null
  payment_method: string | null
  notes: string | null
  estimated_delivery: string | null
  created_at: string
  updated_at: string
}

export interface Notification {
  id: string
  user_id: string
  order_id: string | null
  title: string
  message: string
  is_read: boolean
  created_at: string
}

export interface UserAddress {
  id: string
  user_id: string
  label: string | null
  recipient_name: string
  phone: string
  address: string
  city: string
  province: string | null
  postal_code: string | null
  is_default: boolean
  created_at: string
  updated_at: string
}
