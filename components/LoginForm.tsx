'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

/** Para onde cada tipo de conta pode voltar depois de entrar (só caminhos internos do painel). */
const VOLTA_OK: Record<string, RegExp> = {
  shop: /^\/admin([/?#]|$)/,
  city: /^\/(admin|painel)([/?#]|$)/,
  super: /^\/(admin|painel)([/?#]|$)/,
};
const home = (role: string) => (role === 'shop' ? '/admin' : '/painel');

/** Login único: qualquer conta entra aqui e vai direto para o seu painel. */
export function LoginForm() {
  const volta = useSearchParams().get('volta');
  const destino = (role: string) => (volta && VOLTA_OK[role]?.test(volta) ? volta : home(role));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Quem já está logado vai direto para o painel.
  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((me) => {
      if (me.authenticated) location.replace(destino(me.user.role));
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volta]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Não foi possível entrar.');
      location.href = destino(data.role);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="box">
      <div className="box-head">
        <Link href="/" className="box-close" aria-label="Voltar ao guia">×</Link>
        <b>Entrar</b>
      </div>
      <div className="box-body">
        <Link href="/" className="logo"><img src="/img/c10.svg" alt="" width={32} height={32} /><span>Cidade<b>10</b></span></Link>
        <h1>Bem-vindo de volta</h1>
        <form className="form" onSubmit={submit}>
          {error && <div className="err" role="alert">{error}</div>}
          <div className="fields">
            <label><span>E-mail ou login</span><input name="email" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus /></label>
            <label><span>Senha</span><input name="password" type="password" autoComplete="current-password" required /></label>
          </div>
          <button className="btn btn-brand btn-lg" disabled={busy}>{busy ? 'Entrando…' : 'Continuar'}</button>
        </form>
        <Link className="back" href="/">← Voltar ao guia</Link>
      </div>
    </div>
  );
}
