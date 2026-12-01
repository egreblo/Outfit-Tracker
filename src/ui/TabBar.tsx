import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import styles from './TabBar.module.css';

export interface TabItem {
  to: string;
  label: string;
  icon: IconName;
  /** NavLink "end": aktivna samo na točnoj adresi (za "/"). */
  end?: boolean;
}

export function TabBar({ items }: { items: TabItem[] }) {
  return (
    <nav aria-label="Glavna navigacija" className={styles.bar}>
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `${styles.tab} ${isActive ? styles.active : ''}`}>
          <Icon name={item.icon} size={22} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
