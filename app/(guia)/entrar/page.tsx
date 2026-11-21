import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoginForm } from '@/components/LoginForm';
import '@/styles/entrar.css';

export const metadata: Metadata = { title: 'Entrar · Cidade 10', robots: { index: false } };

/** Login único: admin geral, admin da cidade e barbearia entram pelo mesmo formulário. */
export default function LoginPage() {
  return (
    <div className="login-page">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
