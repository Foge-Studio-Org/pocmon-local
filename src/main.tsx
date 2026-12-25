import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { CrashGuard } from './components/CrashGuard';
import { PublicPage, publicPageAt } from './components/LegalPage';
import { keepStorage } from './utils/keepStorage';
import { PocmonNative, isNative } from './utils/native';
import '@fontsource-variable/anek-latin/wdth.css';
import './index.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root not found');
}

// Browsers let "e", "+" and "-" be typed into number fields, and no amount here needs them. They clean up pasted text themselves.
document.addEventListener('beforeinput', (event) => {
  if (event.target instanceof HTMLInputElement && event.target.type === 'number' && /^[^\d.,]$/.test(event.data ?? '')) {
    event.preventDefault();
  }
});

// Google Play links to these pages, so they open for anyone, without the app around them.
const publicPage = publicPageAt(window.location.pathname);

const root = createRoot(container);
const start = (): void =>
  root.render(
    <StrictMode>
      <CrashGuard>{publicPage ? <PublicPage page={publicPage} /> : <App />}</CrashGuard>
    </StrictMode>,
  );

if (isNative) void keepStorage(PocmonNative).then(start);
else start();
