'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, BadgePercent, ChevronLeft, ChevronRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'

import { ProductCard } from '@/components/storefront/product-card'
import type { Product, Review } from '@/lib/types'

const slides = [
  { label: 'Made to order', title: 'Your idea, in your colour.', copy: 'Custom-coloured 3D printed products made to order, with designs ready to bring home.', image: '/images/hero-printer.png', cta: 'Shop ready-to-print products' },
  { label: 'Creator favourite', title: 'Unique designs, made for you.', copy: 'Choose your colour and make it yours with distinctive products printed just for your space.', image: '/images/products/chess-set.png', cta: 'Explore best sellers' },
  { label: 'Fast turnaround', title: 'More personality. Less waiting.', copy: 'Discover unique ready-to-print products with quick turnaround from order to dispatch.', image: '/images/products/litho-lamp.png', cta: 'See hot deals' },
]

const trustItems: [string, typeof Truck][] = [
  ['Fast Shipping', Truck],
  ['7 Days Return Policy', RotateCcw],
  ['Best Deals', BadgePercent],
  ['Safe Transactions', ShieldCheck],
]

export function HomePage({ products, reviews }: { products: Product[]; reviews: Review[] }) {
  const [slide, setSlide] = useState(0)
  const publishedProducts = products.filter((product) => product.is_published)
  const current = slides[slide]

  useEffect(() => {
    const timer = window.setInterval(() => setSlide((value) => (value + 1) % slides.length), 4000)
    return () => window.clearInterval(timer)
  }, [])

  const advance = (direction: number) => setSlide((value) => (value + direction + slides.length) % slides.length)

  return (
    <div className="w-full bg-background">
      <section className="w-full px-4 pt-5 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-card shadow-sm">
          <div className="grid min-h-[360px] items-stretch md:grid-cols-[.9fr_1.1fr] lg:min-h-[370px]" aria-live="polite">
            <div className="flex flex-col justify-center px-6 py-8 sm:px-10 lg:px-12">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">{current.label}</p>
              <h1 className="mt-3 max-w-xl text-balance text-3xl font-black tracking-tight text-card-foreground sm:text-4xl lg:text-5xl">{current.title}</h1>
              <p className="mt-4 max-w-md leading-7 text-muted-foreground">{current.copy}</p>
              <Link href="/shop" className="mt-7 inline-flex w-fit items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90">{current.cta}<ArrowRight className="size-4" /></Link>
            </div>
            <div className="relative h-[220px] overflow-hidden bg-muted md:h-[370px]"><Image src={current.image} alt={`${current.title} featured image`} fill className="object-cover" sizes="(max-width: 768px) 100vw, 55vw" priority={slide === 0} /></div>
          </div>
          <button aria-label="Previous slide" onClick={() => advance(-1)} className="absolute left-3 top-1/2 rounded-full bg-card/90 p-2 shadow-sm"><ChevronLeft className="size-4" /></button>
          <button aria-label="Next slide" onClick={() => advance(1)} className="absolute right-3 top-1/2 rounded-full bg-card/90 p-2 shadow-sm"><ChevronRight className="size-4" /></button>
        </div>
        <div className="grid grid-cols-2 gap-px border-x border-b border-border bg-border sm:grid-cols-4">
          {trustItems.map(([label, Icon]) => <div key={label} className="flex items-center justify-center gap-2 bg-card px-3 py-4 text-center text-xs font-semibold text-foreground sm:text-sm"><Icon className="size-5 shrink-0 text-primary" />{label}</div>)}
        </div>
      </section>
      <ProductRail title="Best Selling Products" eyebrow="PrintForge picks" products={publishedProducts.slice(0, 5)} reviews={reviews} />
      <ProductRail title="New Arrivals" eyebrow="Just landed" products={publishedProducts.slice(3, 8)} reviews={reviews} />
      <ProductRail title="Hot Deals" eyebrow="Limited time" products={publishedProducts.slice().reverse().slice(0, 5)} reviews={reviews} />
    </div>
  )
}

function ProductRail({ title, eyebrow, products, reviews }: { title: string; eyebrow: string; products: Product[]; reviews: Review[] }) {
  return <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8"><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary">{eyebrow}</p><h2 className="mt-2 text-2xl font-black text-card-foreground">{title}</h2></div><Link href="/shop" className="flex items-center gap-1 text-sm font-bold text-primary">View all <ArrowRight className="size-4" /></Link></div><div className="-mx-4 mt-5 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">{products.map((product) => <div key={product.id} className="w-[250px] shrink-0 snap-start sm:w-[270px]"><ProductCard product={product} reviews={reviews} /></div>)}</div></section>
}

export default HomePage

