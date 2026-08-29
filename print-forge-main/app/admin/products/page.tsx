'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Plus, MoreHorizontal } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchAdminProducts } from '@/lib/admin-data'
import { formatPrice } from '@/lib/utils'
import type { Product } from '@/lib/types'

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAdminProducts().then((data) => {
      setProducts(data)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-48" />
        <div className="mt-8 space-y-4">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-md" />)}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Catalog</p>
          <h1 className="mt-2 text-3xl font-bold">Products</h1>
          <p className="mt-2 text-muted-foreground">Manage your published product catalog from Supabase.</p>
        </div>
        <button type="button" disabled className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground opacity-60" title="Product editor coming soon">
          <Plus className="h-4 w-4" /> Add product
        </button>
      </div>
      <div className="mt-8 overflow-hidden rounded-md border border-border bg-card">
        {products.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">No products in the catalog. Run the seed script to populate.</p>
        ) : (
          <div className="divide-y divide-border">
            {products.map((product) => (
              <div key={product.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                <div className="relative h-14 w-14 overflow-hidden rounded-md bg-muted">
                  <Image src={product.images[0] || '/placeholder.svg'} alt="" fill className="object-cover" sizes="56px" />
                </div>
                <div className="min-w-40 flex-1">
                  <p className="font-semibold">{product.name}</p>
                  <p className="text-sm text-muted-foreground">{product.category_tags.join(' · ')}</p>
                </div>
                <span className="text-sm font-semibold">{formatPrice(product.price)}</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.is_published ? 'bg-emerald-50 text-emerald-700' : 'bg-muted text-muted-foreground'}`}>
                  {product.is_published ? 'Published' : 'Draft'}
                </span>
                <button type="button" aria-label={`Actions for ${product.name}`} className="rounded-md p-2 text-muted-foreground hover:bg-muted">
                  <MoreHorizontal className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
