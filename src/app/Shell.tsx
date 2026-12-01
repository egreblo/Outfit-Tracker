import { Outlet } from 'react-router-dom';
import { TabBar, type TabItem } from '@/ui/TabBar';

/** Donja navigacija. Nova kartica = novi unos (i odgovarajuća <Route> u App.tsx). */
const TABS: TabItem[] = [
  { to: '/', label: 'Danas', icon: 'home', end: true },
  { to: '/ormar', label: 'Ormar', icon: 'shirt' },
  { to: '/zaboravljeno', label: 'Zaboravljeno', icon: 'clock' },
  { to: '/artikl/novi', label: 'Dodaj', icon: 'plus' },
  { to: '/profil', label: 'Profil', icon: 'user' },
];

export function Shell() {
  return (
    <>
      <Outlet />
      <TabBar items={TABS} />
    </>
  );
}
