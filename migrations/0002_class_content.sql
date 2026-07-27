CREATE TABLE class_schedule_items (
  id TEXT PRIMARY KEY,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_time TEXT,
  title TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE class_definitions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  summary TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO class_schedule_items (id, weekday, start_time, title, display_order) VALUES
  ('monday-notes', 0, NULL, 'Studio notes and quiet practice', 1),
  ('tuesday-morning', 1, '06:10', 'Morning practice', 1),
  ('tuesday-focused', 1, '13:30', 'Focused practice', 2),
  ('wednesday-notes', 2, NULL, 'Studio notes and quiet practice', 1),
  ('thursday-morning', 3, '06:10', 'Morning practice', 1),
  ('thursday-focused', 3, '13:30', 'Focused practice', 2),
  ('friday-notes', 4, NULL, 'Studio notes and quiet practice', 1),
  ('saturday-updates', 5, NULL, 'Weekly updates on Instagram', 1),
  ('sunday-updates', 6, NULL, 'Weekly updates on Instagram', 1);

INSERT INTO class_definitions (id, name, summary, display_order) VALUES
  ('hatha', 'Hatha', 'A steady, considered practice for finding alignment and ease.', 1),
  ('vinyasa', 'Vinyasa', 'Breath-led movement that builds warmth, presence, and flow.', 2),
  ('yin', 'Yin', 'A slower practice with time to settle into stillness and release.', 3);
