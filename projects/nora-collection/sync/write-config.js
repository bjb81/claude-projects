// Publish step: write public/config.js from the NF_SUPABASE_URL and NF_SUPABASE_KEY
// environment variables. With either missing, config.js is left as it is.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const url = (process.env.NF_SUPABASE_URL || '').trim();
const key = (process.env.NF_SUPABASE_KEY || '').trim();
if (!url || !key) {
  console.log('NF_SUPABASE_URL or NF_SUPABASE_KEY not set; config.js unchanged.');
} else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) {
  console.error('NF_SUPABASE_URL must look like https://abcd1234.supabase.co');
  process.exit(1);
} else {
  const file = fileURLToPath(new URL('../public/config.js', import.meta.url));
  const body = `window.NF_CONFIG = ${JSON.stringify({ supabaseUrl: url.replace(/\/$/, ''), supabaseKey: key })};\n`;
  writeFileSync(file, `// Written at publish time by sync/write-config.js.\n${body}`);
  console.log('config.js written.');
}
