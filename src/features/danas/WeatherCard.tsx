import { Link } from 'react-router-dom';
import { weatherAdvice, type Weather, type WeatherCondition, type WeatherNeeds } from '@/domain';
import { adviceLabel, tempBandLabel, weatherLabel } from '@/i18n/hr';
import { Chip, Pill } from '@/ui/Chip';
import { Icon, type IconName } from '@/ui/Icon';
import styles from './danas.module.css';

const ICON: Record<WeatherCondition, IconName> = {
  clear: 'sun',
  cloudy: 'cloud',
  fog: 'cloud-fog',
  drizzle: 'cloud-drizzle',
  rain: 'cloud-rain',
  snow: 'snow',
  storm: 'cloud-bolt',
};

interface WeatherCardProps {
  weather?: Weather;
  needs?: WeatherNeeds;
  loading: boolean;
  failed: boolean;
}

/** Današnja prognoza + savjeti što obući za takvo vrijeme. */
export function WeatherCard({ weather, needs, loading, failed }: WeatherCardProps) {
  if (!weather || !needs) {
    return (
      <section className="card">
        <p className="muted">{loading ? 'Učitavam prognozu…' : failed ? 'Prognoza trenutno nije dostupna. Provjeri vezu ili grad u profilu.' : 'Postavi grad u profilu za prognozu.'}</p>
      </section>
    );
  }
  const advice = weatherAdvice(needs);
  const tips = (Object.keys(advice) as Array<keyof typeof advice>).filter((key) => advice[key]);

  return (
    <section className="card stack" style={{ '--gap': '14px' } as React.CSSProperties}>
      <div className="row" style={{ '--gap': '14px' } as React.CSSProperties}>
        <div className={styles.weatherIcon}>
          <Icon name={ICON[weather.condition]} size={34} strokeWidth={1.7} label={weatherLabel[weather.condition]} />
        </div>
        <div className={`display ${styles.temp}`}>{weather.temperatureC}°</div>
        <div className="stack" style={{ '--gap': '6px' } as React.CSSProperties}>
          <div className={styles.pills}>
            <Pill>{tempBandLabel[needs.band]}</Pill>
            {needs.windy && <Pill>Vjetrovito</Pill>}
          </div>
          <span className="muted" style={{ fontSize: 13 }}>{weatherLabel[weather.condition]}</span>
        </div>
      </div>

      <div className={styles.weatherStats}>
        <span><Icon name="wind" size={16} /> Vjetar {weather.windKmh} km/h</span>
        <span><Icon name="drop" size={16} /> Kiša {weather.precipitationProbability}%</span>
        <span><Icon name="thermometer" size={16} /> Osjet {weather.apparentC}°</span>
      </div>

      {tips.length > 0 && (
        <>
          <div className={styles.divider} />
          <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Za ovakvo vrijeme prikladno</span>
            <div className={styles.advice}>
              {tips.map((key) => (
                <Link key={key} to="/ormar">
                  <Chip tone="soft">{adviceLabel[key]}</Chip>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
