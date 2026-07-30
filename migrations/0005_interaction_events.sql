CREATE TABLE interaction_events (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL CHECK (event_name IN ('naver_reservation', 'full_schedule', 'naver_map')),
  event_source TEXT NOT NULL CHECK (event_source IN ('header', 'start_here', 'weekly_schedule', 'studio_location')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_interaction_events_created_at
ON interaction_events (created_at);

CREATE INDEX idx_interaction_events_name_source_created
ON interaction_events (event_name, event_source, created_at);
