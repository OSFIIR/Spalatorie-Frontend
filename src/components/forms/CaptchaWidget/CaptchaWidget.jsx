import TurnstileWidget from '@/components/forms/TurnstileWidget/TurnstileWidget';

/**
 * Wrapper modular pentru CAPTCHA.
 * Providerul activ se controlează prin `VITE_CAPTCHA_PROVIDER` (`turnstile` | `none`),
 * iar cheia publică prin `VITE_CAPTCHA_SITE_KEY` (sau `VITE_TURNSTILE_SITE_KEY`).
 *
 * @param {{ onToken: (token: string | null) => void, resetKey?: number }} props
 */
export default function CaptchaWidget({ onToken, resetKey = 0 }) {
  const provider = import.meta.env.VITE_CAPTCHA_PROVIDER || 'turnstile';
  const siteKey = import.meta.env.VITE_CAPTCHA_SITE_KEY || import.meta.env.VITE_TURNSTILE_SITE_KEY;

  if (provider === 'none' || !siteKey) return null;

  if (provider === 'turnstile') {
    return <TurnstileWidget onToken={onToken} resetKey={resetKey} />;
  }

  return null;
}
