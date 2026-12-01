import { Icon } from '@/ui/Icon';
import styles from './snimanje.module.css';

interface StepperProps {
  labels: string[];
  /** Indeks trenutnog koraka. */
  current: number;
  onGo: (index: number) => void;
}

/** Brojevi koraka povezani crtom; dovršeni su zeleni s kvačicom. Klik vodi na taj korak. */
export function Stepper({ labels, current, onGo }: StepperProps) {
  return (
    <ol className={styles.stepper}>
      {labels.map((label, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'todo';
        return (
          <li key={label} className={styles.step}>
            <button
              type="button"
              className={styles.stepButton}
              data-state={state}
              aria-current={state === 'current' ? 'step' : undefined}
              aria-label={`Korak ${index + 1}: ${label}`}
              onClick={() => onGo(index)}
            >
              <span className={styles.stepDot}>{state === 'done' ? <Icon name="check" size={14} strokeWidth={3} /> : index + 1}</span>
              <span className={styles.stepLabel}>{label}</span>
            </button>
            {index < labels.length - 1 && <span className={styles.stepLine} data-done={index < current} />}
          </li>
        );
      })}
    </ol>
  );
}
