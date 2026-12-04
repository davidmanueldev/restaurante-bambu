"use client";
import { CartContext } from "@/components/AppContext";
import Bars2 from "@/components/icons/Bars2";
import ShoppingCart from "@/components/icons/ShoppingCart";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useContext, useState } from "react";

function AuthLinks({ status, userName }) {
  if (status === "authenticated") {
    return (
      <>
        <Link
          href={"/profile"}
          className="whitespace-nowrap text-sm font-medium text-stone-700 hover:text-stone-950 transition-colors"
        >
          {userName}
        </Link>
        <button
          onClick={() => signOut()}
          className="bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors"
        >
          Salir
        </button>
      </>
    );
  }
  if (status === "unauthenticated" || status === "loading") {
    return (
      <>
        <Link
          href={"/login"}
          className="text-sm font-medium text-stone-600 hover:text-stone-950 transition-colors"
        >
          Iniciar sesión
        </Link>
        <Link
          href={"/register"}
          className="bg-primary-600 hover:bg-primary-700 rounded-lg text-white px-4 py-2 text-sm font-medium transition-colors"
        >
          Registro
        </Link>
      </>
    );
  }
}

export default function Header() {
  const session = useSession();
  const status = session?.status;
  const userData = session.data?.user;
  let userName = userData?.name || userData?.email;
  const { cartProducts } = useContext(CartContext);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const path = usePathname();

  if (userName && userName.includes(" ")) {
    userName = userName.split(" ")[0];
  }

  const navLinks = [
    { href: "/", label: "Inicio" },
    { href: "/menu", label: "Menú" },
    { href: "/pedidos", label: "Armar pedido" },
    { href: "/reservations", label: "Reservar mesa" },
    { href: "/#about", label: "Nosotros" },
    { href: "/#contact", label: "Contacto" },
  ];

  return (
    <header className="py-4 mb-8 border-b border-stone-200/80">
      <div className="flex items-center md:hidden justify-between">
        <Link className="text-stone-900 font-semibold text-lg tracking-tight flex items-center gap-2" href={"/"}>
          <span className="w-2 h-2 rounded-full bg-primary-600 inline-block" />
          Bambú
        </Link>
        <div className="flex gap-2 items-center">
          <Link href={"/cart"} className="relative p-2 rounded-lg text-stone-600 hover:bg-stone-100 transition-colors">
            <ShoppingCart />
            {cartProducts?.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-primary-600 text-white text-[10px] font-medium h-4 min-w-[16px] px-1 flex items-center justify-center rounded-full tabular-nums">
                {cartProducts.length}
              </span>
            )}
          </Link>
          <button
            className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 transition-colors"
            onClick={() => setMobileNavOpen((prev) => !prev)}
          >
            <Bars2 />
          </button>
        </div>
      </div>

      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="md:hidden fixed inset-x-4 top-20 p-5 bg-white rounded-xl shadow-lg z-50 flex flex-col gap-3 border border-stone-200"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm py-1.5 font-medium transition-colors ${
                path === link.href ? "text-primary-700" : "text-stone-600 hover:text-stone-950"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <hr className="border-stone-100 my-1" />
          <div className="flex items-center justify-between gap-3">
            <AuthLinks status={status} userName={userName} />
          </div>
        </div>
      )}

      <div className="hidden md:flex items-center justify-between gap-4">
        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link className="text-stone-900 font-semibold text-lg tracking-tight mr-2 flex items-center gap-2" href={"/"}>
            <span className="w-2 h-2 rounded-full bg-primary-600 inline-block" />
            Bambú
          </Link>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap transition-colors duration-150 ${
                path === link.href
                  ? "text-stone-950 font-medium"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <nav className="flex items-center gap-4 shrink-0">
          <AuthLinks status={status} userName={userName} />
          <Link
            href={"/cart"}
            className="relative p-2 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
            aria-label="Carrito"
          >
            <ShoppingCart />
            {cartProducts?.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-primary-600 text-white text-[10px] font-medium h-4 min-w-[16px] px-1 flex items-center justify-center rounded-full tabular-nums">
                {cartProducts.length}
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
