import './load-env';
import { ensureDb } from '../lib/db';
ensureDb().then(() => console.log('Demo catalog, FAQs, reviews, and class content are seeded.')).catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
