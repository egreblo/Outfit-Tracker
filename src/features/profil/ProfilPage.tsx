import { useProfile, useWardrobe } from '@/queries';
import { ErrorNotice, Page, PageHeader, Spinner } from '@/ui/Page';
import { ProfilForm } from './ProfilForm';
import { StatsCard } from './StatsCard';

/** Profil: statistika, osobni podaci, spol i silueta (proporcije), postavke. */
export function ProfilPage() {
  const profile = useProfile();
  const { items, wears, stats, today } = useWardrobe();
  const initial = profile.data;

  return (
    <Page>
      <PageHeader title="Profil" />
      {profile.error ? (
        <ErrorNotice error={profile.error} onRetry={() => void profile.refetch()} />
      ) : !initial ? (
        <Spinner />
      ) : (
        <>
          <StatsCard items={items} wears={wears} stats={stats} today={today} />
          {/* key: forma se inicijalizira iz spremljenog profila samo jednom */}
          <ProfilForm key="profile" initial={initial} />
        </>
      )}
    </Page>
  );
}
