import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { PortalErrorBoundary } from './components/PortalErrorBoundary.tsx';
import './index.css';

declare global {
  interface Window {
    __TIAGOVERSE_BOOTED__?: boolean;
  }
}

window.__TIAGOVERSE_BOOTED__ = true;
document.getElementById('boot-diagnostic')?.remove();

createRoot(document.getElementById('root')!).render(
  <PortalErrorBoundary>
    <App />
  </PortalErrorBoundary>
);
