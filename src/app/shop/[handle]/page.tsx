import { Suspense } from "react";
import ProductDetail from "@/views/ProductDetail";

export default function ShopProductPage() {
  return (
    <Suspense fallback={null}>
      <ProductDetail />
    </Suspense>
  );
}
