import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export function openDatabase(dbPath) {
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true })
  const db = new DatabaseSync(dbPath)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS sessions (
      id_hash TEXT PRIMARY KEY,
      user_sub TEXT NOT NULL,
      username TEXT NOT NULL DEFAULT '',
      nickname TEXT NOT NULL,
      avatar TEXT,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS oauth_states (
      state TEXT PRIMARY KEY,
      code_verifier TEXT NOT NULL,
      return_to TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_sub TEXT NOT NULL,
      nickname TEXT NOT NULL,
      avatar TEXT,
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'visible',
      ip_hash TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_messages_status_id ON messages(status, id DESC);
    CREATE INDEX IF NOT EXISTS idx_messages_user_time ON messages(user_sub, created_at DESC);

    CREATE TABLE IF NOT EXISTS user_mutes (
      user_sub TEXT PRIMARY KEY,
      reason TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );
  `)

  const q = {
    insertSession: db.prepare(
      'INSERT INTO sessions (id_hash, user_sub, username, nickname, avatar, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ),
    getSession: db.prepare('SELECT * FROM sessions WHERE id_hash = ?'),
    deleteSession: db.prepare('DELETE FROM sessions WHERE id_hash = ?'),
    pruneSessions: db.prepare('DELETE FROM sessions WHERE expires_at < ?'),

    insertState: db.prepare(
      'INSERT INTO oauth_states (state, code_verifier, return_to, created_at) VALUES (?, ?, ?, ?)',
    ),
    getState: db.prepare('SELECT * FROM oauth_states WHERE state = ?'),
    deleteState: db.prepare('DELETE FROM oauth_states WHERE state = ?'),
    pruneStates: db.prepare('DELETE FROM oauth_states WHERE created_at < ?'),

    insertMessage: db.prepare(
      'INSERT INTO messages (user_sub, nickname, avatar, content, status, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ),
    getMessage: db.prepare('SELECT * FROM messages WHERE id = ?'),
    publicMessages: db.prepare(
      "SELECT id, user_sub, nickname, avatar, content, created_at FROM messages WHERE status = 'visible' ORDER BY id DESC LIMIT ? OFFSET ?",
    ),
    publicCount: db.prepare("SELECT COUNT(*) AS c FROM messages WHERE status = 'visible'"),
    adminMessages: db.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT ? OFFSET ?'),
    adminMessagesByStatus: db.prepare('SELECT * FROM messages WHERE status = ? ORDER BY id DESC LIMIT ? OFFSET ?'),
    adminCount: db.prepare('SELECT COUNT(*) AS c FROM messages'),
    adminCountByStatus: db.prepare('SELECT COUNT(*) AS c FROM messages WHERE status = ?'),
    adminSearch: db.prepare(
      "SELECT * FROM messages WHERE (nickname LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\' OR user_sub LIKE ? ESCAPE '\\') ORDER BY id DESC LIMIT ? OFFSET ?",
    ),
    adminSearchCount: db.prepare(
      "SELECT COUNT(*) AS c FROM messages WHERE (nickname LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\' OR user_sub LIKE ? ESCAPE '\\')",
    ),
    adminStatusSearch: db.prepare(
      "SELECT * FROM messages WHERE status = ? AND (nickname LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\' OR user_sub LIKE ? ESCAPE '\\') ORDER BY id DESC LIMIT ? OFFSET ?",
    ),
    adminStatusSearchCount: db.prepare(
      "SELECT COUNT(*) AS c FROM messages WHERE status = ? AND (nickname LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\' OR user_sub LIKE ? ESCAPE '\\')",
    ),
    updateMessageStatus: db.prepare('UPDATE messages SET status = ? WHERE id = ?'),
    deleteMessage: db.prepare('DELETE FROM messages WHERE id = ?'),
    lastUserMessageAt: db.prepare('SELECT created_at FROM messages WHERE user_sub = ? ORDER BY id DESC LIMIT 1'),
    userCountSince: db.prepare('SELECT COUNT(*) AS c FROM messages WHERE user_sub = ? AND created_at >= ?'),

    getMute: db.prepare('SELECT * FROM user_mutes WHERE user_sub = ?'),
    listMutes: db.prepare('SELECT * FROM user_mutes ORDER BY created_at DESC'),
    upsertMute: db.prepare(
      'INSERT INTO user_mutes (user_sub, reason, created_at) VALUES (?, ?, ?) ON CONFLICT(user_sub) DO UPDATE SET reason = excluded.reason, created_at = excluded.created_at',
    ),
    deleteMute: db.prepare('DELETE FROM user_mutes WHERE user_sub = ?'),
  }

  return {
    raw: db,
    ...q,
    cleanup() {
      const now = Date.now()
      q.pruneSessions.run(now)
      q.pruneStates.run(now - 3600_000)
    },
    close() {
      db.close()
    },
  }
}
