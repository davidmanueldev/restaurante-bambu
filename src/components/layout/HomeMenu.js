'use client';
import SectionHeaders from "@/components/layout/SectionHeaders";
import MenuItem from "@/components/menu/MenuItem";
import Link from "next/link";
import {useEffect, useState} from "react";

export default function HomeMenu() {
  const [bestSellers, setBestSellers] = useState([]);

  useEffect(() => {
    fetch('/api/menu-items')
      .then(res => res.json())
      .then(menuItems => {
        if (Array.isArray(menuItems)) {
          setBestSellers(menuItems.slice(-3));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section className="mt-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <SectionHeaders
          subHeader="De la parrilla"
          mainHeader="Platos destacados"
        />
        <Link
          href="/menu"
          className="text-sm font-medium text-primary-700 hover:text-primary-800 transition-colors mb-8"
        >
          Ver menú completo →
        </Link>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {bestSellers?.length > 0 && bestSellers.map(item => (
          <MenuItem key={item._id} {...item} />
        ))}
      </div>
    </section>
  );
}
