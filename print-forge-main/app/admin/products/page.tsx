'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { MoreHorizontal, Plus } from 'lucide-react'
import { ProductFormModal } from '@/components/admin/product-form-modal'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import {
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminProducts,
  setAdminProductPublished,
  updateAdminProduct,
  type AdminProductInput,
} from '@/lib/admin-data'
import { formatPrice } from '@/lib/utils'
import type { Product } from '@/lib/types'

export default function AdminProductsPage() {
  const { toast } = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create')
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const loadProducts = useCallback(async () => {
    const data = await fetchAdminProducts()
    setProducts(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function openCreateModal() {
    setModalMode('create')
    setEditingProduct(null)
    setModalOpen(true)
  }

  function openEditModal(product: Product) {
    setModalMode('edit')
    setEditingProduct(product)
    setModalOpen(true)
    setOpenMenuId(null)
  }

  async function handleSave(input: AdminProductInput) {
    setSubmitting(true)
    const result =
      modalMode === 'create'
        ? await createAdminProduct(input)
        : await updateAdminProduct(editingProduct!.id, input)

    setSubmitting(false)
    if (!result.ok || !result.product) {
      throw new Error(result.error ?? 'Could not save product.')
    }

    setModalOpen(false)
    await loadProducts()
    toast(modalMode === 'create' ? 'Product added' : 'Product updated', { variant: 'success' })
  }

  async function handleUnpublish(product: Product) {
    setOpenMenuId(null)
    const result = await setAdminProductPublished(product.id, !product.is_published)
    if (!result.ok) {
      toast('Could not update product', { description: result.error, variant: 'destructive' })
      return
    }
    await loadProducts()
    toast(product.is_published ? 'Product unpublished' : 'Product published', { variant: 'success' })
  }

  async function handleDelete(product: Product) {
    setOpenMenuId(null)
    const confirmed = window.confirm(`Delete "${product.name}"? This cannot be undone.`)
    if (!confirmed) return

    const result = await deleteAdminProduct(product.id)
    if (!result.ok) {
      toast('Could not delete product', { description: result.error, variant: 'destructive' })
      return
    }
    await loadProducts()
    toast('Product deleted', { variant: 'success' })
  }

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
        <Button type="button" onClick={openCreateModal}>
          <Plus className="h-4 w-4" /> Add product
        </Button>
      </div>

      <div className="mt-8 overflow-hidden rounded-md border border-border bg-card">
        {products.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No products in the catalog yet. Add your first product to get started.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {products.map((product) => (
              <div key={product.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                <div className="relative h-14 w-14 overflow-hidden rounded-md bg-muted">
                  <Image
                    src={product.images[0] || '/placeholder.svg'}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="56px"
                  />
                </div>
                <div className="min-w-40 flex-1">
                  <p className="font-semibold">{product.name}</p>
                  <p className="text-sm text-muted-foreground">{product.category_tags.join(' · ') || 'Uncategorized'}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">{formatPrice(product.price)}</p>
                  {product.compare_at_price != null && product.compare_at_price > 0 && (
                    <p className="text-xs text-muted-foreground line-through">
                      {formatPrice(product.compare_at_price)}
                    </p>
                  )}
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    product.is_published ? 'bg-emerald-50 text-emerald-700' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {product.is_published ? 'Published' : 'Draft'}
                </span>
                <div className="relative" ref={openMenuId === product.id ? menuRef : undefined}>
                  <button
                    type="button"
                    aria-label={`Actions for ${product.name}`}
                    aria-expanded={openMenuId === product.id}
                    onClick={() => setOpenMenuId((current) => (current === product.id ? null : product.id))}
                    className="rounded-md p-2 text-muted-foreground hover:bg-muted"
                  >
                    <MoreHorizontal className="h-5 w-5" />
                  </button>
                  {openMenuId === product.id && (
                    <div className="absolute right-0 top-full z-20 mt-1 w-44 rounded-md border border-border bg-popover p-1 shadow-lg">
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUnpublish(product)}
                        className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
                      >
                        {product.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(product)}
                        className="block w-full rounded-md px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ProductFormModal
        open={modalOpen}
        mode={modalMode}
        product={editingProduct}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        submitting={submitting}
      />
    </div>
  )
}
