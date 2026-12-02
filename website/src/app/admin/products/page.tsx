import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import Image from 'next/image'
import { Plus, Edit, Package } from 'lucide-react'
import { formatRupiah } from '@/lib/utils'
import { mediaSrc } from '@/lib/media'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import type { Product } from '@/types/database'

export default async function AdminProductsPage() {
  const supabase = createClient()
  const { data: products } = await supabase
    .from('products')
    .select('*, category:categories(name)')
    .order('created_at', { ascending: false })

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
      <AdminPageHeader
        title="Kelola Produk"
        description={`${products?.length ?? 0} produk`}
        action={
          <Link href="/admin/products/new" className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Tambah Produk
          </Link>
        }
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-border">
                <th className="text-left px-4 py-3 text-gray-500 text-sm font-medium">Produk</th>
                <th className="text-left px-4 py-3 text-gray-500 text-sm font-medium hidden sm:table-cell">Kategori</th>
                <th className="text-left px-4 py-3 text-gray-500 text-sm font-medium">Harga</th>
                <th className="text-left px-4 py-3 text-gray-500 text-sm font-medium hidden md:table-cell">Stok</th>
                <th className="text-left px-4 py-3 text-gray-500 text-sm font-medium hidden md:table-cell">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {(products as Product[])?.map(p => (
                <tr key={p.id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative w-10 h-10 rounded overflow-hidden bg-surface flex-shrink-0">
                        {p.images[0] ? (
                          <Image src={mediaSrc(p.images[0])} alt={p.name} fill className="object-cover" unoptimized />
                        ) : (
                          <Package className="w-5 h-5 text-gray-400 absolute inset-0 m-auto" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-gray-900 text-sm font-medium truncate max-w-xs">{p.name}</p>
                        <p className="text-gray-500 text-xs">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className="text-gray-600 text-sm">{(p as unknown as { category: { name: string } }).category?.name}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-gray-900 text-sm font-medium">{formatRupiah(p.price)}</span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className={`text-sm ${p.stock === 0 ? 'text-red-600' : p.stock < 10 ? 'text-yellow-600' : 'text-green-600'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className={`badge text-xs ${p.is_active ? 'bg-green-500/15 text-green-700' : 'bg-gray-500/10 text-gray-500'}`}>
                      {p.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="text-brand hover:text-brand-light transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
