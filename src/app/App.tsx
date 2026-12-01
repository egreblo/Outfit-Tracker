import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { Services } from '@/domain';
import { ServicesProvider } from '@/queries';
import { AuthGate } from './AuthGate';
import { Shell } from './Shell';
import { ArtiklPage } from '@/features/artikl/ArtiklPage';
import { DanasPage } from '@/features/danas/DanasPage';
import { GeneratorPage } from '@/features/generator/GeneratorPage';
import { NosimPage } from '@/features/nosim/NosimPage';
import { OrmarPage } from '@/features/ormar/OrmarPage';
import { OutfitPage } from '@/features/outfit/OutfitPage';
import { ProfilPage } from '@/features/profil/ProfilPage';
import { SnimanjePage } from '@/features/snimanje/SnimanjePage';
import { ZaboravljenoPage } from '@/features/zaboravljeno/ZaboravljenoPage';

/**
 * Popis ekrana (ruta). Novi ekran = nova <Route>.
 * HashRouter (adrese oblika #/ormar) radi na GitHub Pages bez posebne podrške poslužitelja.
 */
export function App({ services }: { services: Services }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } } }),
  );
  return (
    <ServicesProvider services={services}>
      <QueryClientProvider client={queryClient}>
        <HashRouter>
          <AuthGate>
            <Routes>
              {/* Ekrani s donjom navigacijom */}
              <Route element={<Shell />}>
                <Route index element={<DanasPage />} />
                <Route path="ormar" element={<OrmarPage />} />
                <Route path="zaboravljeno" element={<ZaboravljenoPage />} />
                <Route path="profil" element={<ProfilPage />} />
              </Route>
              {/* Ekrani preko cijelog zaslona (imaju strelicu "natrag") */}
              <Route path="dodaj" element={<SnimanjePage />} />
              <Route path="artikl/novi" element={<ArtiklPage />} />
              <Route path="artikl/:id" element={<ArtiklPage />} />
              <Route path="generator" element={<GeneratorPage />} />
              <Route path="nosim" element={<NosimPage />} />
              <Route path="outfit" element={<OutfitPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthGate>
        </HashRouter>
      </QueryClientProvider>
    </ServicesProvider>
  );
}
