import { ProductsTable } from "@/components/admin/products-table";
import { requireAdmin } from "@/server/auth";
import { listProducts } from "@/server/store";

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await listProducts({ includeInactive: true });
  return (
    <>
      <h1 className="text-xl">Products</h1>
      <p className="mt-2 max-w-prose text-sm text-soft">
        A new price is used by the store, the cart and the advisor as soon as it is saved.
      </p>
      <ProductsTable products={products} />
    </>
  );
}
