'use client';
import {signIn} from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import {useState} from "react";

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginInProgress, setLoginInProgress] = useState(false);

  async function handleFormSubmit(ev) {
    ev.preventDefault();
    setLoginInProgress(true);
    await signIn('credentials', {email, password, callbackUrl: '/'});
    setLoginInProgress(false);
  }

  return (
    <section className="mt-10 mb-24">
      <div className="max-w-md mx-auto bg-white p-8 rounded-2xl border border-stone-200/80 shadow-sm">
        <p className="text-xs font-medium text-stone-500 mb-1">Restaurante Bambú</p>
        <h1 className="text-2xl font-medium tracking-tight text-stone-900 mb-6">
          Iniciar sesión
        </h1>

        <form className="space-y-3" onSubmit={handleFormSubmit}>
          <div>
            <label>Correo electrónico</label>
            <input
              type="email"
              name="email"
              placeholder="correo@ejemplo.com"
              value={email}
              disabled={loginInProgress}
              onChange={ev => setEmail(ev.target.value)}
              required
            />
          </div>
          <div>
            <label>Contraseña</label>
            <input
              type="password"
              name="password"
              placeholder="Tu contraseña"
              value={password}
              disabled={loginInProgress}
              onChange={ev => setPassword(ev.target.value)}
              required
            />
          </div>
          <div className="pt-2">
            <button disabled={loginInProgress} type="submit" className="primary w-full py-2.5">
              {loginInProgress ? 'Ingresando...' : 'Iniciar sesión'}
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
            ¿Aún no tienes cuenta?{' '}
            <Link className="text-primary-700 font-medium hover:underline" href="/register">
              Crear cuenta
            </Link>
          </p>
        </form>
      </div>
    </section>
  );
}
