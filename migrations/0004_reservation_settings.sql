CREATE TABLE reservation_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  naver_reservation_url TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO reservation_settings (id, naver_reservation_url) VALUES
  (1, 'https://pcmap.place.naver.com/place/1046628757/ticket?entry=bmp');
