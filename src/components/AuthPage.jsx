import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { registerUser } from '../api/tasks';
import './AuthPage.css';

function AuthPage({ mode }) {
  const isRegistering = mode === 'register';
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsSubmitting(true);

    try {
      if (isRegistering) {
        await registerUser({ name, email, password });
        navigate('/login', {
          replace: true,
          state: { notice: 'Account created. Sign in to continue.' },
        });
      } else {
        await login({ email, password });
        const destination = location.state?.from?.pathname ?? '/';
        navigate(destination, { replace: true });
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel" aria-labelledby="auth-heading">
        <p className="auth-eyebrow">TEAMFLOW</p>
        <h1 id="auth-heading">{isRegistering ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-description">
          {isRegistering
            ? 'Create an account to start organizing your team tasks.'
            : 'Sign in to open your task board.'}
        </p>

        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegistering && (
            <label>
              Name
              <input
                autoComplete="name"
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </label>
          )}
          <label>
            Email
            <input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            Password
            <input
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              maxLength={128}
              minLength={isRegistering ? 8 : undefined}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
            {isRegistering && <span className="auth-hint">Use at least 8 characters.</span>}
          </label>
          <button className="primary-button" disabled={isSubmitting} type="submit">
            {isSubmitting
              ? 'Please wait...'
              : isRegistering
                ? 'Create account'
                : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegistering ? 'Already have an account?' : 'New to TeamFlow?'}{' '}
          <Link to={isRegistering ? '/login' : '/register'}>
            {isRegistering ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </section>
    </main>
  );
}

export default AuthPage;
