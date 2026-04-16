import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser, registerUser } from '../services/auth';
import type { UserRole } from '../types/models';

export default function AuthPage() {
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Моля, попълни email и парола.');
      return;
    }

    if (password.length < 6) {
      setError('Паролата трябва да е поне 6 символа.');
      return;
    }

    try {
      setLoading(true);

      if (mode === 'register') {
        await registerUser(email, password, role);
      } else {
        await loginUser(email, password);
      }

      navigate('/app/home');
    } catch (submitError: unknown) {
      console.error(submitError);
      setError('Възникна грешка. Провери данните и опитай отново.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          {mode === 'login' ? 'Вход' : 'Регистрация'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Влез в системата за управление на авто сервиз.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Парола
            </label>
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          {mode === 'register' ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Роля
              </label>
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as UserRole)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              >
                <option value="user">user</option>
                <option value="staff">staff</option>
                <option value="admin">admin</option>
              </select>
            </div>
          ) : null}

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Зареждане...' : mode === 'login' ? 'Вход' : 'Създай профил'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode((current) => (current === 'login' ? 'register' : 'login'));
            setError('');
          }}
          className="mt-4 text-sm text-blue-600 hover:text-blue-700"
        >
          {mode === 'login'
            ? 'Нямаш акаунт? Регистрирай се'
            : 'Вече имаш акаунт? Влез'}
        </button>
      </div>
    </div>
  );
}