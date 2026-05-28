-- ============================================
-- ADYEN WORLD CUP 2026 — FULL DATABASE SCHEMA
-- ============================================

-- 1. Tabla de perfiles
CREATE TABLE IF NOT EXISTS profiles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE,
  avatar VARCHAR(10) DEFAULT '⚽',
  color VARCHAR(7) DEFAULT '#00D4AA',
  is_admin BOOLEAN DEFAULT FALSE,
  is_simulated BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Tabla de equipos
CREATE TABLE IF NOT EXISTS teams (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(3) NOT NULL UNIQUE,
  flag VARCHAR(10) NOT NULL,
  group_letter VARCHAR(1) NOT NULL,
  fun_fact TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Tabla de partidos
CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  home_team_id INTEGER REFERENCES teams(id),
  away_team_id INTEGER REFERENCES teams(id),
  phase VARCHAR(20) NOT NULL CHECK (phase IN ('groups', 'round_of_32', 'round_of_16', 'quarter', 'semi', 'final', 'third_place')),
  group_name VARCHAR(10),
  match_date TIMESTAMP NOT NULL,
  status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'live', 'finished', 'cancelled')),
  home_score INTEGER,
  away_score INTEGER,
  multiplier INTEGER DEFAULT 1,
  fun_fact_duel TEXT,
  fun_fact_home TEXT,
  fun_fact_away TEXT,
  locked BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 4. Tabla de predicciones
CREATE TABLE IF NOT EXISTS predictions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES profiles(id),
  match_id INTEGER REFERENCES matches(id),
  home_score INTEGER NOT NULL,
  away_score INTEGER NOT NULL,
  points INTEGER DEFAULT 0,
  exact INTEGER DEFAULT 0,
  close INTEGER DEFAULT 0,
  winner INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, match_id)
);

-- 5. Categorías de premios
CREATE TABLE IF NOT EXISTS award_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  points INTEGER DEFAULT 5,
  icon VARCHAR(10) DEFAULT '🏆',
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 6. Opciones de premios
CREATE TABLE IF NOT EXISTS award_options (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES award_categories(id),
  name VARCHAR(255) NOT NULL,
  country VARCHAR(100),
  flag VARCHAR(10),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 7. Predicciones de premios
CREATE TABLE IF NOT EXISTS award_predictions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES profiles(id),
  category_id INTEGER REFERENCES award_categories(id),
  option_id INTEGER REFERENCES award_options(id),
  points INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, category_id)
);

-- 8. Resultados de premios (admin)
CREATE TABLE IF NOT EXISTS award_results (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES award_categories(id) UNIQUE,
  option_id INTEGER REFERENCES award_options(id),
  set_by INTEGER REFERENCES profiles(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 9. Cache de ranking
CREATE TABLE IF NOT EXISTS ranking_cache (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES profiles(id),
  position INTEGER NOT NULL,
  total_points INTEGER DEFAULT 0,
  match_points INTEGER DEFAULT 0,
  award_points INTEGER DEFAULT 0,
  exact_count INTEGER DEFAULT 0,
  close_count INTEGER DEFAULT 0,
  winner_count INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- TRIGGER: MAX 2 USERS PER SAME RESULT
-- ============================================
CREATE OR REPLACE FUNCTION check_prediction_limit()
RETURNS TRIGGER AS $$
DECLARE
  count_same_score INTEGER;
BEGIN
  SELECT COUNT(*) INTO count_same_score
  FROM predictions
  WHERE match_id = NEW.match_id
    AND home_score = NEW.home_score
    AND away_score = NEW.away_score
    AND user_id != NEW.user_id;

  IF count_same_score >= 2 THEN
    RAISE EXCEPTION 'Resultado agotado. Haber corrido antes.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS enforce_prediction_limit ON predictions;
CREATE TRIGGER enforce_prediction_limit
BEFORE INSERT OR UPDATE ON predictions
FOR EACH ROW
EXECUTE FUNCTION check_prediction_limit();

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_results ENABLE ROW LEVEL SECURITY;

-- Public read
CREATE POLICY "read_profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "read_teams" ON teams FOR SELECT USING (true);
CREATE POLICY "read_matches" ON matches FOR SELECT USING (true);
CREATE POLICY "read_predictions" ON predictions FOR SELECT USING (true);
CREATE POLICY "read_award_categories" ON award_categories FOR SELECT USING (true);
CREATE POLICY "read_award_options" ON award_options FOR SELECT USING (true);
CREATE POLICY "read_award_predictions" ON award_predictions FOR SELECT USING (true);
CREATE POLICY "read_award_results" ON award_results FOR SELECT USING (true);

-- Write own predictions
CREATE POLICY "insert_predictions" ON predictions FOR INSERT WITH CHECK (true);
CREATE POLICY "update_predictions" ON predictions FOR UPDATE USING (true);
CREATE POLICY "insert_award_preds" ON award_predictions FOR INSERT WITH CHECK (true);
CREATE POLICY "update_award_preds" ON award_predictions FOR UPDATE USING (true);
