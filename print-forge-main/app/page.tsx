import { getPublicCatalog } from '@/lib/catalog'
import { HomePage } from '@/components/storefront/home-page'

export default async function Page() {
  const { products, reviews } = await getPublicCatalog()
  return <HomePage products={products} reviews={reviews} />
}
