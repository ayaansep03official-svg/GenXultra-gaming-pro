CREATE TABLE IF NOT EXISTS gaming_likes (
  browser_id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);