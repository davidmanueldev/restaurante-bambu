"use client";
import {signIn} from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import {useState} from "react";

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);
  const [userCreated, setUserCreated] = useState(false);
  const [error, setError] = useState(false);

  async function handleFormSubmit(ev) {
    ev.preventDefault();
    setCreatingUser(true);
    setError(false);
    setUserCreated(false);
    const response = await fetch('/api/register', {
      method: 'POST',
      body: JSON.stringify({email, password}),
      headers: {'Content-Type': 'application/json'},
    });
    if (response.ok) {
      setUserCreated(true);
    } else {
      setError(true);
    }
    setCreatingUser(false);
  }

  return (
    <section className="mt-10 mb-24">
      <div className="max-w-md mx-auto bg-white p-8 rounded-2xl border border-stone-200/80 shadow-sm">
        <p className="text-xs font-medium text-stone-500 mb-1">Restaurante Bambú</p>
        <h1 className="text-2xl font-medium tracking-tight text-stone-900 mb-6">
          Crear cuenta
        </h1>

        {userCreated && (
          <div className="mb-5 bg-primary-50/70 p-3.5 rounded-lg border border-primary-200 text-primary-900 text-xs">
            Cuenta creada. Ya puedes{' '}
            <Link className="underline font-medium" href={'/login'}>iniciar sesión</Link>.
          </div>
        )}

        {error && (
          <div className="mb-5 bg-red-50 p-3.5 rounded-lg border border-red-200 text-red-800 text-xs">
            No se pudo crear la cuenta. Verifica el correo o intenta de nuevo.
          </div>
        )}

        <form className="space-y-3" onSubmit={handleFormSubmit}>
          <div>
            <label>Correo electrónico</label>
            <input
              type="email"
              placeholder="correo@ejemplo.com"
              value={email}
              disabled={creatingUser}
              onChange={ev => setEmail(ev.target.value)}
              required
            />
          </div>
          <div>
            <label>Contraseña</label>
            <input
              type="password"
              placeholder="Mínimo 5 caracteres"
              value={password}
              disabled={creatingUser}
              onChange={ev => setPassword(ev.target.value)}
              required
            />
          </div>
          <div className="pt-2">
            <button type="submit" disabled={creatingUser} className="primary w-full py-2.5">
              {creatingUser ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </div>

          <div className="my-5 flex items-center gap-3">
            <hr className="grow border-stone-200" />
            <span className="text-xs text-stone-400">o continuar con</span>
            <hr className="grow border-stone-200" />
          </div>

          <button
            type="button"
            onClick={() => signIn('google', {callbackUrl: '/'})}
            className="w-full bg-white hover:bg-stone-50 text-stone-700 border border-stone-200 py-2.5"
          >
            <Image src={'/google.png'} alt={'Google'} width={18} height={18} />
            Google
          </button>

          <p className="text-center text-xs text-stone-500 pt-4">
            ¿Ya tienes una cuenta?{' '}
            <Link className="text-primary-700 font-medium hover:underline" href={'/login'}>
              Iniciar sesión
            </Link>
          </p>
        </form>
      </div>
    </section>
  );
}
