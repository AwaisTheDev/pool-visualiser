import VisualiserPage from './pages/VisualiserPage.jsx';
import { useEmbedConfig } from './hooks/useEmbedConfig.js';

export default function App() {
  const embedConfig = useEmbedConfig();
  return <VisualiserPage embedConfig={embedConfig} />;
}
