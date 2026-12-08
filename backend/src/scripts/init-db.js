import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { runMigrations } from './migrations.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '../../data/database.sqlite3');
const db = new Database(DB_PATH);

db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

const schema = `
-- ============================================================
-- Tables de référence
-- ============================================================

CREATE TABLE IF NOT EXISTS PROJECT (
    id                              INTEGER PRIMARY KEY AUTOINCREMENT,
    key                             VARCHAR(50) NOT NULL UNIQUE,
    project_name                    VARCHAR(255) NOT NULL,
    localisation                    VARCHAR(100),
    board                           INTEGER,
    origin_board_id                 INTEGER,
    stop_sprint                     VARCHAR(50),
    with_week_end                   BOOLEAN NOT NULL DEFAULT 0,
    offset_ticket_by_sprint         INTEGER,
    flux_over_day                   INTEGER,
    lead_time_for_day               INTEGER,
    day_for_duree_by_complexite     INTEGER,
    percentage_exclusion            INTEGER,
    mode_complexite                 BOOLEAN NOT NULL DEFAULT 0,
    max_day_in_version              INTEGER,
    show_version_more_x_tickets     INTEGER,
    nb_last_version_load            INTEGER,
    nb_week_in_sprint               INTEGER,
    number_of_sprint_for_ano_inc    INTEGER,
    objectif_sle70                  INTEGER,
    objectif_sle85                  INTEGER,
    label_sle_ok                    VARCHAR(50),
    label_sle_ko                    VARCHAR(50),
    filtre_supp                     TEXT,
    fields_supp                     TEXT,
    mode                            VARCHAR(20),
    scrummaster                     VARCHAR(255),
    productowner                    VARCHAR(255),
    deliverylead                    VARCHAR(255),
    responsablesolution             VARCHAR(255),
    chefprojet                      VARCHAR(255),
    with_division_dev               BOOLEAN NOT NULL DEFAULT 0,
    label_division_dev              VARCHAR(50),
    cycle_time_start                VARCHAR(20),
    cycle_time_end                  VARCHAR(20),
    with_actions                    BOOLEAN NOT NULL DEFAULT 0,
    project_actions                 VARCHAR(100),
    filtre_supp_actions             TEXT,
    ano_inc_is_done                 VARCHAR(100),
    delai_va_prod                   INTEGER,
    day_in_sprint                   INTEGER,
    ignore_sprint                   TEXT
);

CREATE TABLE IF NOT EXISTS ANOMALIE_TYPE (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    label   VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS INCIDENT_TYPE (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    label   VARCHAR(255) NOT NULL
);


-- ============================================================
-- Tables enfants de PROJECT (1 -> N)
-- ============================================================

CREATE TABLE IF NOT EXISTS PROJECT_JIRA_KEY (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    jira_key        VARCHAR(100) NOT NULL,
    FOREIGN KEY (project_id) REFERENCES PROJECT(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS STATUS (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    code            VARCHAR(255) NOT NULL,
    etat            VARCHAR(20),
    enum_time       INTEGER,
    ignore_debit    BOOLEAN NOT NULL DEFAULT 0,
    FOREIGN KEY (project_id) REFERENCES PROJECT(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ACTION_STATUS (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    code            VARCHAR(100) NOT NULL,
    etat            VARCHAR(20),
    FOREIGN KEY (project_id) REFERENCES PROJECT(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS EPIC_STATUS (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    code            VARCHAR(100) NOT NULL,
    etat            VARCHAR(20),
    FOREIGN KEY (project_id) REFERENCES PROJECT(id) ON DELETE CASCADE
);


-- ============================================================
-- Tables de jointure (N -> N)
-- ============================================================

CREATE TABLE IF NOT EXISTS PROJECT_ANOMALIE (
    project_id          INTEGER NOT NULL,
    anomalie_type_id    INTEGER NOT NULL,
    PRIMARY KEY (project_id, anomalie_type_id),
    FOREIGN KEY (project_id) REFERENCES PROJECT(id) ON DELETE CASCADE,
    FOREIGN KEY (anomalie_type_id) REFERENCES ANOMALIE_TYPE(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS PROJECT_INCIDENT (
    project_id          INTEGER NOT NULL,
    incident_type_id    INTEGER NOT NULL,
    PRIMARY KEY (project_id, incident_type_id),
    FOREIGN KEY (project_id) REFERENCES PROJECT(id) ON DELETE CASCADE,
    FOREIGN KEY (incident_type_id) REFERENCES INCIDENT_TYPE(id) ON DELETE CASCADE
);


-- ============================================================
-- Tables mapping
-- ============================================================

CREATE TABLE IF NOT EXISTS PROJECT_MAPPING_COLUMN (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id      INTEGER NOT NULL,
    code            VARCHAR(20) NOT NULL,
    label           VARCHAR(255) NOT NULL DEFAULT '',
    position        INTEGER NOT NULL DEFAULT 0,
    parent_code     VARCHAR(20),
    FOREIGN KEY (project_id) REFERENCES PROJECT(id) ON DELETE CASCADE,
    UNIQUE(project_id, code)
);

CREATE INDEX IF NOT EXISTS idx_mapping_column_project ON PROJECT_MAPPING_COLUMN(project_id);


-- ============================================================
-- Tables des indicateurs de notation
-- ============================================================

CREATE TABLE IF NOT EXISTS RATING_INDICATOR (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id          INTEGER NOT NULL,
    title               VARCHAR(255) NOT NULL,
    normalized_title    VARCHAR(255) NOT NULL,
    type                VARCHAR(30) NOT NULL,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (project_id) REFERENCES PROJECT(id) ON DELETE CASCADE,
    CHECK (LENGTH(TRIM(title)) > 0),
    CHECK (LENGTH(TRIM(normalized_title)) > 0),
    CHECK (type IN ('USERS', 'TEAM')),
    UNIQUE (project_id, type, normalized_title)
);

CREATE TABLE IF NOT EXISTS RATING_AXIS (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    indicator_id        INTEGER NOT NULL,
    label               VARCHAR(255) NOT NULL,
    normalized_label    VARCHAR(255) NOT NULL,
    position            INTEGER NOT NULL,

    FOREIGN KEY (indicator_id) REFERENCES RATING_INDICATOR(id) ON DELETE CASCADE,
    CHECK (LENGTH(TRIM(label)) > 0),
    CHECK (LENGTH(TRIM(normalized_label)) > 0),
    CHECK (position >= 0),
    UNIQUE (indicator_id, normalized_label),
    UNIQUE (indicator_id, position),
    UNIQUE (indicator_id, id)
);

CREATE TABLE IF NOT EXISTS RATING_ENTRY (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    indicator_id        INTEGER NOT NULL,
    axis_id             INTEGER NOT NULL,
    entry_date          TEXT NOT NULL,
    value               REAL NOT NULL,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (indicator_id) REFERENCES RATING_INDICATOR(id) ON DELETE CASCADE,
    FOREIGN KEY (indicator_id, axis_id) REFERENCES RATING_AXIS(indicator_id, id) ON DELETE CASCADE,
    CHECK (entry_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    CHECK (TYPEOF(value) IN ('integer', 'real')),
    CHECK (value >= 0),
    CHECK (ABS(value * 100 - ROUND(value * 100)) < 0.0000001),
    UNIQUE (indicator_id, axis_id, entry_date)
);

CREATE INDEX IF NOT EXISTS idx_rating_indicator_project ON RATING_INDICATOR(project_id);
CREATE INDEX IF NOT EXISTS idx_rating_indicator_project_type ON RATING_INDICATOR(project_id, type);
CREATE INDEX IF NOT EXISTS idx_rating_axis_indicator ON RATING_AXIS(indicator_id);
CREATE INDEX IF NOT EXISTS idx_rating_entry_indicator_date ON RATING_ENTRY(indicator_id, entry_date);
CREATE INDEX IF NOT EXISTS idx_rating_entry_axis ON RATING_ENTRY(axis_id);


-- ============================================================
-- Tables log
-- ============================================================

CREATE TABLE IF NOT EXISTS AUDIT_LOG (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    action          TEXT NOT NULL,
    details         TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Index sur les clés étrangères
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_jira_key_project         ON PROJECT_JIRA_KEY(project_id);
CREATE INDEX IF NOT EXISTS idx_status_project           ON STATUS(project_id);
CREATE INDEX IF NOT EXISTS idx_action_status_project    ON ACTION_STATUS(project_id);
CREATE INDEX IF NOT EXISTS idx_epic_status_project      ON EPIC_STATUS(project_id);
CREATE INDEX IF NOT EXISTS idx_project_anomalie_type    ON PROJECT_ANOMALIE(anomalie_type_id);
CREATE INDEX IF NOT EXISTS idx_project_incident_type    ON PROJECT_INCIDENT(incident_type_id);

`;

try {
    db.exec(schema);
    // Applique les migrations sur une base créée par une version précédente du schéma.
    runMigrations(db);
    console.log(`Base initialisé : ${DB_PATH}`);

    const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
        .all();
    console.log('Tables crées :', tables.map((t) => t.name).join(', '));
} catch (err) {
    console.error("Erreur lors de l'initialisation :", err.message);
    process.exitCode = 1;
} finally {
    db.close();
}