'use client';

import { useActionState } from 'react';
import { login } from '@/app/admin/actions';

export function LoginForm() {
  const [problem, action, waiting] = useActionState(login, undefined);
  return (
    <form action={action}>
      <label className="field">
        <span>Password</span>
        <input name="password" type="password" autoComplete="current-password" required autoFocus aria-describedby="login-problem" />
      </label>
      <p id="login-problem" role="alert" className="admin-problem">
        {problem}
      </p>
      <button className="button" disabled={waiting}>
        {waiting ? 'Signing in' : 'Sign in'}
      </button>
    </form>
  );
}
