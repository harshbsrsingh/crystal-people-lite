import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal() {
  try {
    const raw = readFileSync(resolve(process.cwd(), '.env.local'), 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // Rely on process.env if .env.local does not exist
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or Supabase key in .env.local / environment.');
  process.exit(1);
}

// Parse generated seed SQL or import ts? Keeping this plain Node ESM compatible:
// Read the JSON snapshot exported alongside seed.sql, or run seed.sql directly in Supabase SQL Editor.
const snapshotPath = resolve(process.cwd(), 'supabase/seed-data.json');
const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));

const supabase = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  console.log(`Seeding ${snapshot.employees.length} Crystal Group profiles...`);
  const { error: empError } = await supabase
    .from('employees')
    .upsert(snapshot.employees, { onConflict: 'id' });

  if (empError) {
    console.error('Failed to upsert employees:', empError.message);
    process.exit(1);
  }

  console.log(`Seeding ${snapshot.reviews.length} monthly performance reviews...`);
  const { error: revError } = await supabase
    .from('monthly_reviews')
    .upsert(snapshot.reviews, { onConflict: 'employee_id,review_month' });

  if (revError) {
    console.error('Failed to upsert monthly_reviews:', revError.message);
    process.exit(1);
  }

  console.log('Done! Supabase database seeded.');
}

main();
