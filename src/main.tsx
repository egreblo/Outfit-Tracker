import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@/ui/base.css';
import '@/app/app.css';
import { App } from '@/app/App';
import { createServices } from '@/app/container';

// Service worker: omogućuje instalaciju na početni zaslon i rad bez mreže.
registerSW({ immediate: true });

const container = document.getElementById('root');
if (!container) throw new Error('Nedostaje element #root.');
const root = createRoot(container);

createServices()
  .then((services) => {
    root.render(
      <StrictMode>
        <App services={services} />
      </StrictMode>,
    );
  })
  .catch((error: unknown) => {
    console.error(error);
    root.render(<p style={{ padding: 24 }}>Aplikaciju nije moguće pokrenuti: {error instanceof Error ? error.message : String(error)}</p>);
  });
