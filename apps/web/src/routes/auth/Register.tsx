import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FormattedMessage, useIntl } from 'react-intl';

import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { authClient } from '../../lib/auth-client.js';
import { useUIStore } from '../../lib/store.js';
import { mensajeDeAcceso, mensajeDeError } from '../../lib/errores.js';
import { tx } from '../../lib/idioma.js';

export function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const showToast = useUIStore((s) => s.showToast);
  const { formatMessage } = useIntl();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Validación de consent: el checkbox es obligatorio (Ley 25.326 / GDPR art. 6).
    if (!consent) {
      setError(formatMessage({ id: 'auth.signup.consent.required' }));
      return;
    }

    setLoading(true);
    try {
      const res = await authClient.signUp.email({ email, password, name });
      if (res.error) {
        setError(mensajeDeAcceso(res.error));
      } else {
        showToast(formatMessage({ id: 'auth.signup.success' }), 'success');
        navigate('/listas');
      }
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 animate-fade-in">
      <Input
        label={formatMessage({ id: 'auth.name' })}
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="name"
      />
      <Input
        type="email"
        label={formatMessage({ id: 'auth.email' })}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        required
      />
      <Input
        type="password"
        label={formatMessage({ id: 'auth.password' })}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
        hint={tx('Mínimo 8 caracteres', 'At least 8 characters')}
        minLength={8}
        required
      />

      <label className="flex items-start gap-2 text-xs text-parchment-300">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-blood-500"
          required
        />
        <span>
          <FormattedMessage
            id="auth.signup.consent"
            values={{
              privacy: (
                <Link
                  to="/legal/privacy"
                  className="text-bronze-400 underline-offset-4 hover:underline"
                >
                  {formatMessage({ id: 'auth.signup.consent.privacy' })}
                </Link>
              ),
              terms: (
                <Link
                  to="/legal/terms"
                  className="text-bronze-400 underline-offset-4 hover:underline"
                >
                  {formatMessage({ id: 'auth.signup.consent.terms' })}
                </Link>
              ),
            }}
          />
        </span>
      </label>

      {error && <p className="text-sm text-blood-400">{error}</p>}
      <Button type="submit" loading={loading} fullWidth size="lg">
        <FormattedMessage id="auth.signup.cta" />
      </Button>
      <p className="text-center text-sm text-parchment-300">
        <FormattedMessage id="auth.login" /> ·{' '}
        <Link to="/login" className="text-blood-400 underline-offset-4 hover:underline">
          →
        </Link>
      </p>
    </form>
  );
}
