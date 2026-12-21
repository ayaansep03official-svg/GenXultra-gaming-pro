-- Run this once in the Cloudflare D1 database already bound as GAMING_VISITOR_DB.
CREATE TABLE IF NOT EXISTS gaming_videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('video', 'short')),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
  video_id TEXT NOT NULL CHECK (length(video_id) = 11),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Seed the two YouTube uploads already supplied by the site owner.
INSERT INTO gaming_videos (kind, title, video_id)
SELECT 'short', 'Latest YouTube Short', '6dbcKYlfgsk'
WHERE NOT EXISTS (SELECT 1 FROM gaming_videos WHERE video_id = '6dbcKYlfgsk');
INSERT INTO gaming_videos (kind, title, video_id)
SELECT 'video', 'Latest YouTube Video', '2W5CI2RoJvo'
WHERE NOT EXISTS (SELECT 1 FROM gaming_videos WHERE video_id = '2W5CI2RoJvo');
