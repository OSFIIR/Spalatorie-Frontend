import TurnstileWidget from '@rares/components/forms/TurnstileWidget/TurnstileWidget';

export default function CaptchaWidget({ onToken, resetKey = 0 }) {
  const provider = import.meta.env.VITE_CAPTCHA_PROVIDER || 'turnstile';
  const siteKey = import.meta.env.VITE_CAPTCHA_SITE_KEY || import.meta.env.VITE_TURNSTILE_SITE_KEY;

  if (provider === 'none' || !siteKey) return null;

  if (provider === 'turnstile') {
    return <TurnstileWidget onToken={onToken} resetKey={resetKey} />;
  }

  return null;
}
