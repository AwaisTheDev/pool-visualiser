import { useMemo } from 'react';
import VisualiserPage from './pages/VisualiserPage';

function getEmbedConfig() {
  if (typeof document === 'undefined') return null;
  const script = document.querySelector('script[data-notification-email]');
  if (!script) return null;
  return {
    notificationEmail: script.getAttribute('data-notification-email'),
    brandColor: script.getAttribute('data-brand-color') || '#0ea5e9',
    companyName: script.getAttribute('data-company-name') || 'Pool Renovation',
    logoUrl: script.getAttribute('data-logo-url'),
    maxGenerations: parseInt(script.getAttribute('data-max-generations') || '3', 10),
    formWebhook: script.getAttribute('data-form-webhook'),
  };
}

export default function App() {
  const config = useMemo(getEmbedConfig, []);
  return <VisualiserPage embedConfig={config} />;
}
