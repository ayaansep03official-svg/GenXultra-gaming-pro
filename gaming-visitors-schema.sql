-- Run this once in the Cloudflare D1 database connected to the Gaming Pro Pages project.
CREATE TABLE IF NOT EXISTS gaming_visitors (
  visitor_id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
