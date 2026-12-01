import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import styles from './Button.module.css';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface CommonProps {
  variant?: Variant;
  /** Širina 100% */
  block?: boolean;
  icon?: IconName;
  children: ReactNode;
}

function classes({ variant = 'primary', block }: Pick<CommonProps, 'variant' | 'block'>): string {
  return [styles.button, styles[variant], block ? styles.block : ''].join(' ');
}

export function Button({ variant, block, icon, children, type = 'button', ...rest }: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={classes({ variant, block })} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}

/** Isti izgled kao Button, ali je poveznica na drugi ekran. */
export function LinkButton({ variant, block, icon, children, ...rest }: CommonProps & LinkProps) {
  return (
    <Link className={classes({ variant, block })} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </Link>
  );
}
