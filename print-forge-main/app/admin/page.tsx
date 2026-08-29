'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Boxes, PackageCheck, ShieldCheck, ShoppingBag, Users, DollarSign, type LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/lib/auth-context'
import { getAdminStats } from '@/lib/admin-data'
import { formatPrice } from '@/lib/utils'
import type { Order } from '@/lib/types'

export default function AdminPage() {
  const { user } = useAuth()
  const master = user?.role === 'MASTER_ADMIN'
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ revenue: 0, orderCount: 0, productCount: 0, customerCount: 0 })
  const [orders, setOrders] = useState<Order[]>([])

  useEffect(() => {
    getAdminStats().then((data) => {
      setStats({
        revenue: data.revenue,
        orderCount: data.orderCount,
        productCount: data.productCount,
        customerCount: data.customerCount,
      })
      setOrders(data.orders)
      setLoading(false)
    })
  }, [])

  const visibleOrders = master
    ? orders
    : orders.filter((order) => order.status === 'PENDING' || order.status === 'IN_PRODUCTION')

  const cards: Array<[string, string, string, LucideIcon]> = master
    ? [
        ['Revenue', formatPrice(stats.revenue), 'All non-cancelled orders', DollarSign],
        ['Orders', String(stats.orderCount), 'Across all channels', ShoppingBag],
        ['Products', String(stats.productCount), 'Published catalog items', Boxes],
        ['Customers', String(stats.customerCount), 'Registered accounts', Users],
      ]
    : [
        ['Open orders', String(visibleOrders.length), 'Awaiting fulfillment', PackageCheck],
        ['Inventory', String(stats.productCount), 'Catalog items', Boxes],
        ['Scope', `${user?.scopes?.length ?? 0} areas`, 'Assigned permissions', ShieldCheck],
      ]

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-64" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-md" />)}
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{master ? 'Master control' : 'Operations desk'}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{master ? 'Business overview' : 'Fulfillment queue'}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Signed in as {user?.email}.</p>
        </div>
        <span className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm">
          <ShieldCheck className="size-4 text-primary" /> {master ? 'Full access' : 'Scoped staff access'}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, note, Icon]) => (
          <div key={label} className="rounded-md border border-border bg-card p-5">
            <Icon className="size-5 text-primary" aria-hidden="true" />
            <p className="mt-5 text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{note}</p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-md border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
          <div>
            <h2 className="font-semibold">Recent orders</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {master ? 'All recent customer activity.' : 'Orders in your operations scope.'}
            </p>
          </div>
          <Link href="/admin/products" className="text-sm font-medium text-primary hover:underline">Manage inventory</Link>
        </div>
        {visibleOrders.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {visibleOrders.slice(0, 6).map((order) => (
              <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <p className="font-medium">#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {order.items.length} items · {formatPrice(order.total_amount)}
                  </p>
                </div>
                <span className="rounded-sm bg-muted px-2.5 py-1 text-xs font-semibold">{order.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
