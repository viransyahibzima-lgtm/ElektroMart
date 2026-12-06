'use client'

import { useState } from 'react'
import { Star, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/authStore'
import type { Product, Review } from '@/types/database'
import toast from 'react-hot-toast'

interface Props {
  product: Product
  reviews: Review[]
}

export default function ReviewSection({ product, reviews: initialReviews }: Props) {
  const [reviews, setReviews] = useState(initialReviews)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [hovered, setHovered] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const { user } = useAuthStore()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return toast.error('Silakan login terlebih dahulu')
    setSubmitting(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('reviews')
      .insert({ product_id: product.id, user_id: user.id, rating, comment })
      .select('*, profile:profiles(full_name, avatar_url)')
      .single()

    if (error) {
      toast.error(error.message.includes('unique') ? 'Kamu sudah pernah mengulas produk ini' : error.message)
    } else {
      setReviews(r => [data as Review, ...r])
      setComment('')
      setRating(5)
      toast.success('Ulasan berhasil dikirim!')
      router.refresh()
    }
    setSubmitting(false)
  }

  return (
    <div className="mt-16">
      <h2 className="text-2xl font-bold text-gray-800 mb-8 flex items-center gap-2">
        <span className="w-1 h-6 bg-brand rounded-full" />
        Ulasan Pembeli ({reviews.length})
      </h2>

      <div className="grid lg:grid-cols-3 gap-10">
        {/* Form */}
        <div className="lg:col-span-1">
          <div className="card p-6">
            <h3 className="text-gray-800 font-semibold mb-4">Tulis Ulasan</h3>
            {user ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <p className="text-gray-500 text-sm mb-2">Rating</p>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(s => (
                      <button
                        key={s}
                        type="button"
                        onMouseEnter={() => setHovered(s)}
                        onMouseLeave={() => setHovered(0)}
                        onClick={() => setRating(s)}
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            s <= (hovered || rating)
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'text-gray-600'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Ceritakan pengalamanmu dengan produk ini..."
                  rows={4}
                  className="input resize-none"
                />
                <button type="submit" disabled={submitting} className="btn-primary w-full">
                  {submitting ? 'Mengirim...' : 'Kirim Ulasan'}
                </button>
              </form>
            ) : (
              <div className="text-center py-4">
                <p className="text-gray-500 text-sm mb-3">Login untuk menulis ulasan</p>
                <a href="/auth/login" className="btn-primary inline-block text-sm py-2 px-4">
                  Login
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Reviews list */}
        <div className="lg:col-span-2 space-y-4">
          {reviews.length === 0 ? (
            <div className="card p-8 text-center text-gray-500">
              Belum ada ulasan. Jadilah yang pertama mengulas!
            </div>
          ) : (
            reviews.map(review => (
              <div key={review.id} className="card p-5">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 bg-brand/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-brand" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-800 font-medium text-sm">
                        {review.profile?.full_name ?? 'Pengguna'}
                      </span>
                      <span className="text-gray-500 text-xs">
                        {new Date(review.created_at).toLocaleDateString('id-ID')}
                      </span>
                    </div>
                    <div className="flex mt-1">
                      {[1, 2, 3, 4, 5].map(s => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                {review.comment && (
                  <p className="text-gray-700 text-sm leading-relaxed">{review.comment}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
