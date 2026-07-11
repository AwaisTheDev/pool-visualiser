import { useMemo } from 'react';

export function useEmbedConfig() {
  return useMemo(() => {
    if (typeof document === 'undefined') return null;
    const script = document.querySelector('script[data-notification-email]');
    if (!script) return null;

    return {
      notificationEmail: script.getAttribute('data-notification-email'),
      brandColor: script.getAttribute('data-brand-color') || '#0ea5e9',
      companyName: script.getAttribute('data-company-name') || 'Pool Renovation',
      logoUrl: script.getAttribute('data-logo-url'),
      privacyUrl: script.getAttribute('data-privacy-url'),
      maxGenerations: parseInt(script.getAttribute('data-max-generations') || '3', 10),
    };
  }, []);
}
