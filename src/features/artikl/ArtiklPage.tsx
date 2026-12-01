import { useParams } from 'react-router-dom';
import { useItem } from '@/queries';
import { EmptyState, ErrorNotice, Page, PageHeader, Spinner } from '@/ui/Page';
import { ArtiklForm } from './ArtiklForm';
import { draftFromItem, emptyDraft } from '../shared/itemDraft';

/** Ruta /artikl/novi (novi) i /artikl/:id (uređivanje): učita predmet i prikaže formu. */
export function ArtiklPage() {
  const { id } = useParams();
  const item = useItem(id);

  if (!id) return <ArtiklForm key="novi" initial={emptyDraft()} />;
  if (item.isLoading) {
    return (
      <Page withTabBar={false}>
        <Spinner />
      </Page>
    );
  }
  if (item.error) {
    return (
      <Page withTabBar={false}>
        <PageHeader title="Artikl" backTo="/ormar" size="lg" />
        <ErrorNotice error={item.error} onRetry={() => void item.refetch()} />
      </Page>
    );
  }
  if (!item.data) {
    return (
      <Page withTabBar={false}>
        <PageHeader title="Artikl" backTo="/ormar" size="lg" />
        <EmptyState title="Artikl nije pronađen" text="Možda je obrisan ili arhiviran." actionLabel="Natrag u ormar" actionTo="/ormar" />
      </Page>
    );
  }
  // key = id: kad se promijeni artikl, forma se ponovno inicijalizira
  return <ArtiklForm key={item.data.id} itemId={item.data.id} initial={draftFromItem(item.data)} />;
}
