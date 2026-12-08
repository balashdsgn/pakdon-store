import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/ui';
import Checkout from '@/components/checkout/Checkout';
import { catalog } from '@/lib/api/catalog';
import { checkout } from '@/lib/checkout/server';
import '@/styles/checkout.css';

export const metadata: Metadata = {
  title: 'Корзина',
  description:
    'Проверьте состав заказа и выберите способ получения и оплаты упаковки.',
  alternates: { canonical: '/cart' },
};
export default async function CartPage() {
  const [factories, points, popular] = await Promise.all([
    checkout.getFactories(),
    checkout.getPickupPoints({}),
    catalog.getPopular(),
  ]);
  return (
    <>
      <Breadcrumbs items={[{ label: 'Корзина' }]} />
      <Checkout factories={factories} points={points} popular={popular} />
    </>
  );
}
