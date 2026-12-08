import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { runMigrations } from '../scripts/migrations.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database(path.join(__dirname, "../../data/database.sqlite3"));

db.pragma('foreign_keys = ON');
// Met la base à jour au démarrage pour éviter d'oublier une migration après une mise à jour du code.
runMigrations(db);

export default db;