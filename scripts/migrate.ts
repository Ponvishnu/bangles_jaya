import './load-env';
import { ensureDb } from '../lib/db';
ensureDb().then(() => console.log('Database schema is ready.')).catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
