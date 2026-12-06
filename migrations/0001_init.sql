-- 검색 결과가 없던 검색어 (익명: 검색어와 날짜만)
CREATE TABLE IF NOT EXISTS misses (id INTEGER PRIMARY KEY AUTOINCREMENT, q TEXT NOT NULL, day TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS misses_q ON misses (q);
-- '이 순위가 있었으면 좋겠어요' 제안 (익명: 문구, 그때 검색어, 날짜만)
CREATE TABLE IF NOT EXISTS suggestions (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, q TEXT, day TEXT NOT NULL);
-- 날짜별 저장 수 (하루 한도 지키기)
CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, n INTEGER NOT NULL);
