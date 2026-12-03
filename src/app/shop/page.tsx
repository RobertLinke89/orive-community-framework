import { Suspense } from "react";
import type { Metadata } from "next";
import Shop from "@/views/Shop";

export const metadata: Metadata = {
  title: "ORIVE Shop – Tools, Equipment & Facilitator PowerUps",
  description:
    "Kuratierte Tools für Breathwork, Eisbaden, Sound Healing & Yoga sowie einmalige PowerUps für Facilitators und Studios.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage() {
  return (
    <Suspense fallback={null}>
      <Shop />
    </Suspense>
  );
}
