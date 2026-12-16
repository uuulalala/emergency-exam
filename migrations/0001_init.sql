PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS questions (id INTEGER PRIMARY KEY, question TEXT NOT NULL, options_json TEXT NOT NULL, answer TEXT NOT NULL CHECK(answer IN ('A','B','C','D')), enabled INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS exam_sessions (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, question_ids_json TEXT NOT NULL, answers_json TEXT, score INTEGER, correct_count INTEGER, wrong_count INTEGER, blank_count INTEGER, status TEXT NOT NULL DEFAULT 'in_progress', started_at TEXT NOT NULL, submitted_at TEXT, ip_hash TEXT);
CREATE INDEX IF NOT EXISTS idx_sessions_phone ON exam_sessions(phone);
CREATE INDEX IF NOT EXISTS idx_sessions_submitted ON exam_sessions(submitted_at);
CREATE TABLE IF NOT EXISTS admin_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
