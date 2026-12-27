import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/LoginForm';
import { Logo } from '@/components/site/Logo';
import { isSignedIn } from '@/lib/auth';

export default async function LoginPage() {
  if (await isSignedIn()) redirect('/admin');
  return (
    <main className="admin-login">
      <Logo />
      <h1 className="display">Admin panel</h1>
      <LoginForm />
    </main>
  );
}
