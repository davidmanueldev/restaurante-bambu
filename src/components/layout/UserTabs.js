'use client';
import Link from "next/link";
import {usePathname} from "next/navigation";

export default function UserTabs({isAdmin}) {
  const path = usePathname();

  const itemClass = (active) =>
    `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
      active
        ? 'bg-stone-900 text-white'
        : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
    }`;

  return (
    <nav className="flex items-center gap-1.5 flex-wrap border-b border-stone-200/80 pb-4 mb-8">
      <Link className={itemClass(path === '/profile')} href={'/profile'}>
        Perfil
      </Link>
      <Link className={itemClass(path === '/recompensas')} href={'/recompensas'}>
        Recompensas
      </Link>
      <Link className={itemClass(path === '/orders')} href={'/orders'}>
        Pedidos
      </Link>

      {isAdmin && (
        <>
          <span className="h-4 w-px bg-stone-200 mx-1.5 hidden sm:inline-block" />
          <Link className={itemClass(path === '/pos')} href={'/pos'}>
            POS
          </Link>
          <Link className={itemClass(path === '/kitchen')} href={'/kitchen'}>
            Cocina
          </Link>
          <Link className={itemClass(path === '/admin/reservations')} href={'/admin/reservations'}>
            Reservaciones
          </Link>
          <Link className={itemClass(path === '/categories')} href={'/categories'}>
            Categorías
          </Link>
          <Link className={itemClass(path.includes('menu-items'))} href={'/menu-items'}>
            Menú
          </Link>
          <Link className={itemClass(path.includes('/users'))} href={'/users'}>
            Usuarios
          </Link>
          <Link className={itemClass(path === '/analytics')} href={'/analytics'}>
            Analítica
          </Link>
        </>
      )}
    </nav>
  );
}
