'use client'

import { FormEvent, useEffect, useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import type { AdminProductInput } from '@/lib/admin-data'
import { MATERIALS } from '@/data/mockData'
import type { ColorOption, Material, Product } from '@/lib/types'

export type ProductFormState = {
  name: string
  description: string
  price: string
  compare_at_price: string
  category: string
  images: string
  colors: string
  materials: string
  lead_time_min: string
  lead_time_max: string
  published: boolean
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  description: '',
  price: '',
  compare_at_price: '',
  category: '',
  images: '',
  colors: '',
  materials: '',
  lead_time_min: '3',
  lead_time_max: '5',
  published: false,
}

type FieldErrors = Partial<Record<keyof ProductFormState, string>>

function parseList(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function parseColors(value: string): ColorOption[] {
  return parseList(value).map((name) => ({ name, hex: '#64748b' }))
}

function parseMaterials(value: string): Material[] {
  return parseList(value).map((name) => {
    const known = MATERIALS.find((m) => m.name.toLowerCase() === name.toLowerCase())
    return known ?? {
      id: name.toLowerCase().replace(/\s+/g, '-'),
      name,
      description: '',
      priceMultiplier: 1,
    }
  })
}

function productToForm(product: Product): ProductFormState {
  return {
    name: product.name,
    description: product.description,
    price: String(product.price),
    compare_at_price: product.compare_at_price != null ? String(product.compare_at_price) : '',
    category: product.category_tags[0] ?? '',
    images: product.images.join(', '),
    colors: product.available_colors.map((c) => c.name).join(', '),
    materials: product.available_materials.map((m) => m.name).join(', '),
    lead_time_min: String(product.lead_time_days[0] ?? 3),
    lead_time_max: String(product.lead_time_days[1] ?? 5),
    published: product.is_published,
  }
}

function validateForm(values: ProductFormState): FieldErrors {
  const errors: FieldErrors = {}
  if (!values.name.trim()) errors.name = 'Name is required.'
  if (!values.price.trim()) errors.price = 'Price is required.'
  else if (Number.isNaN(Number(values.price)) || Number(values.price) < 0) {
    errors.price = 'Enter a valid price.'
  }
  if (values.compare_at_price.trim()) {
    const compare = Number(values.compare_at_price)
    if (Number.isNaN(compare) || compare < 0) errors.compare_at_price = 'Enter a valid compare-at price.'
  }
  const min = Number(values.lead_time_min)
  const max = Number(values.lead_time_max)
  if (Number.isNaN(min) || min < 1) errors.lead_time_min = 'Enter a valid minimum lead time.'
  if (Number.isNaN(max) || max < min) errors.lead_time_max = 'Maximum must be at least the minimum.'
  return errors
}

function toAdminProductInput(values: ProductFormState): AdminProductInput {
  return {
    name: values.name.trim(),
    description: values.description.trim(),
    price: Number(values.price),
    compare_at_price: values.compare_at_price.trim() ? Number(values.compare_at_price) : null,
    category: values.category.trim(),
    images: parseList(values.images),
    available_colors: parseColors(values.colors),
    available_materials: parseMaterials(values.materials),
    lead_time_days: [Number(values.lead_time_min), Number(values.lead_time_max)],
    is_published: values.published,
  }
}

export function ProductFormModal({
  open,
  mode,
  product,
  onClose,
  onSubmit,
  submitting,
}: {
  open: boolean
  mode: 'create' | 'edit'
  product: Product | null
  onClose: () => void
  onSubmit: (input: AdminProductInput) => Promise<void>
  submitting: boolean
}) {
  const [values, setValues] = useState<ProductFormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    if (!open) return
    setValues(product ? productToForm(product) : EMPTY_FORM)
    setErrors({})
    setSubmitError('')
  }, [open, product])

  function update<K extends keyof ProductFormState>(key: K, value: ProductFormState[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setSubmitError('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const nextErrors = validateForm(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    try {
      await onSubmit(toAdminProductInput(values))
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not save product.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'Add product' : 'Edit product'}
      description="Manage catalog details stored in Supabase."
      className="max-h-[90vh] max-w-2xl overflow-y-auto"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="product-name">Name *</Label>
          <Input
            id="product-name"
            value={values.name}
            onChange={(e) => update('name', e.target.value)}
            aria-invalid={!!errors.name}
          />
          {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
        </div>

        <div>
          <Label htmlFor="product-description">Description</Label>
          <Textarea
            id="product-description"
            rows={4}
            value={values.description}
            onChange={(e) => update('description', e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="product-price">Price *</Label>
            <Input
              id="product-price"
              type="number"
              min="0"
              step="0.01"
              value={values.price}
              onChange={(e) => update('price', e.target.value)}
              aria-invalid={!!errors.price}
            />
            {errors.price && <p className="mt-1 text-xs text-destructive">{errors.price}</p>}
          </div>
          <div>
            <Label htmlFor="product-compare">Compare at price</Label>
            <Input
              id="product-compare"
              type="number"
              min="0"
              step="0.01"
              value={values.compare_at_price}
              onChange={(e) => update('compare_at_price', e.target.value)}
              aria-invalid={!!errors.compare_at_price}
            />
            {errors.compare_at_price && (
              <p className="mt-1 text-xs text-destructive">{errors.compare_at_price}</p>
            )}
          </div>
        </div>

        <div>
          <Label htmlFor="product-category">Category</Label>
          <Input
            id="product-category"
            value={values.category}
            onChange={(e) => update('category', e.target.value)}
            placeholder="office, organization"
          />
        </div>

        <div>
          <Label htmlFor="product-images">Images (comma-separated URLs)</Label>
          <Textarea
            id="product-images"
            rows={3}
            value={values.images}
            onChange={(e) => update('images', e.target.value)}
            placeholder="https://example.com/image-1.png, https://example.com/image-2.png"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="product-colors">Available colors</Label>
            <Input
              id="product-colors"
              value={values.colors}
              onChange={(e) => update('colors', e.target.value)}
              placeholder="Navy, White, Charcoal"
            />
          </div>
          <div>
            <Label htmlFor="product-materials">Available materials</Label>
            <Input
              id="product-materials"
              value={values.materials}
              onChange={(e) => update('materials', e.target.value)}
              placeholder="PLA, PETG, ABS"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="product-lead-min">Lead time min (days)</Label>
            <Input
              id="product-lead-min"
              type="number"
              min="1"
              value={values.lead_time_min}
              onChange={(e) => update('lead_time_min', e.target.value)}
              aria-invalid={!!errors.lead_time_min}
            />
            {errors.lead_time_min && (
              <p className="mt-1 text-xs text-destructive">{errors.lead_time_min}</p>
            )}
          </div>
          <div>
            <Label htmlFor="product-lead-max">Lead time max (days)</Label>
            <Input
              id="product-lead-max"
              type="number"
              min="1"
              value={values.lead_time_max}
              onChange={(e) => update('lead_time_max', e.target.value)}
              aria-invalid={!!errors.lead_time_max}
            />
            {errors.lead_time_max && (
              <p className="mt-1 text-xs text-destructive">{errors.lead_time_max}</p>
            )}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={values.published}
            onChange={(e) => update('published', e.target.checked)}
            className="size-4 accent-primary"
          />
          Published on storefront
        </label>

        {submitError && (
          <p className="text-sm text-destructive" role="alert">
            {submitError}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : mode === 'create' ? 'Add product' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
