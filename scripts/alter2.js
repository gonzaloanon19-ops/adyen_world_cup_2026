const { Client } = require('pg');
const c = new Client('postgresql://postgres:%5BG0nzal0_am192010%5D@db.snzhcetamgrmdlxjhfba.supabase.co:5432/postgres');
c.connect().then(() => {
  return c.query(`ALTER TABLE matches DROP CONSTRAINT matches_phase_check; ALTER TABLE matches ADD CONSTRAINT matches_phase_check CHECK (phase IN ('groups', 'round_of_32', 'round_of_16', 'quarter', 'semi', 'final', 'third_place'));`);
}).then(() => {
  console.log('Done');
  c.end();
}).catch(e => {
  console.error(e);
  c.end();
});
