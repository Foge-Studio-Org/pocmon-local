import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { keepStorage } from './utils/keepStorage';
import { PocmonNative, isNative } from './utils/native';
import '@fontsource-variable/anek-latin/wdth.css';
import './index.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root not found');
}

const root = createRoot(container);
const start = (): void =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

if (isNative) void keepStorage(PocmonNative).then(start);
else start();
