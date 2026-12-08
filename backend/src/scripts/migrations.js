// Migrations SQLite versionnées par PRAGMA user_version.
// Chaque migration est idempotente afin de pouvoir être rejouée sans risque sur une base déjà à jour.

function hasColumn(db, tableName, columnName) {
    return db.prepare(`PRAGMA table_info(${tableName})`).all().some((column) => column.name === columnName);
}

function hasTable(db, tableName) {
    return Boolean(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?").get(tableName));
}

const MIGRATIONS = [
    {
        version: 1,
        description: "Ajoute parent_code aux colonnes du mapping pour gérer les sous-catégories (2.1, 3.2...)",
        up(db) {
            if (!hasColumn(db, "PROJECT_MAPPING_COLUMN", "parent_code")) {
                db.exec(`ALTER TABLE PROJECT_MAPPING_COLUMN ADD COLUMN parent_code VARCHAR(20)`);
            }
        }
    }
];

// Ne fait rien tant que init-db.js n'a pas créé le schéma : le script d'initialisation appliquera alors les migrations.
export function runMigrations(db) {
    if (!hasTable(db, "PROJECT_MAPPING_COLUMN")) {return;}
    const currentVersion = Number(db.prepare("PRAGMA user_version").get().user_version ?? 0);
    MIGRATIONS.filter((migration) => migration.version > currentVersion).forEach((migration) => {
        db.exec("BEGIN");
        try {
            migration.up(db);
            db.exec(`PRAGMA user_version = ${migration.version}`);
            db.exec("COMMIT");
            console.log(`Migration ${migration.version} appliquée : ${migration.description}`);
        } catch (error) {
            db.exec("ROLLBACK");
            throw error;
        }
    });
}
