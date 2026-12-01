/**
 * KORIJEN SASTAVLJANJA ("composition root"): jedino mjesto koje zna koje su
 * konkretne implementacije u igri. Sve ostalo ovisi samo o sučeljima iz domene.
 *
 *   Supabase podešen  -> prava baza + prijava (src/data/supabase)
 *   inače             -> DEMO način: lokalna baza u pregledniku + demo podaci
 *
 * Želiš zamijeniti uslugu (npr. drugu prognozu)? Napiši novi adapter koji
 * implementira WeatherProvider i ovdje ga ukopčaj.
 */
import { toDay, type Services } from '@/domain';
import { createDemoAuth } from '@/data/demoAuth';
import { LocalDb } from '@/data/local/db';
import { createLocalData } from '@/data/local/repositories';
import { seedDemoData } from '@/data/local/seed';
import { createSupabase, isSupabaseConfigured } from '@/data/supabase/client';
import { createSupabaseData } from '@/data/supabase/repositories';
import { createOpenMeteo } from '@/services/weather/openMeteo';
import { createVisionService } from '@/services/vision/visionService';

export async function createServices(): Promise<Services> {
  const weather = createOpenMeteo();
  const vision = createVisionService();

  if (isSupabaseConfigured) {
    return { ...createSupabaseData(createSupabase()), weather, vision, mode: 'supabase' };
  }

  const db = new LocalDb();
  await seedDemoData(db, toDay(new Date()));
  return { ...createLocalData(db), auth: createDemoAuth(), weather, vision, mode: 'demo' };
}
