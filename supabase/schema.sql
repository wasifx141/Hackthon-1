-- ══════════════════════════════════════════════════
-- NutriAI Database Schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL)
-- ══════════════════════════════════════════════════

-- ── User Profiles ──
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  age INT,
  gender TEXT,
  weight_kg REAL,
  height_cm REAL,
  activity_level TEXT,
  health_goal TEXT,
  allergies TEXT[] DEFAULT '{}',
  diet TEXT,
  cuisines TEXT[] DEFAULT '{}',
  daily_calories INT DEFAULT 2000,
  daily_protein INT DEFAULT 150,
  daily_carbs INT DEFAULT 200,
  daily_fat INT DEFAULT 67,
  bmi REAL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ── Food Store Items ──
CREATE TABLE IF NOT EXISTS food_store_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  qty TEXT NOT NULL DEFAULT '1',
  category TEXT NOT NULL CHECK (category IN ('dairy', 'fruits_veg', 'pantry')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ── Meals ──
CREATE TABLE IF NOT EXISTS meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  calories INT DEFAULT 0,
  protein REAL DEFAULT 0,
  carbs REAL DEFAULT 0,
  fat REAL DEFAULT 0,
  fiber REAL DEFAULT 0,
  meal_type TEXT,
  source TEXT DEFAULT 'manual',
  recipe_data JSONB,
  image_url TEXT,
  logged_at TIMESTAMPTZ DEFAULT now(),
  status TEXT DEFAULT 'logged'
);

-- ── Meal Feedback ──
CREATE TABLE IF NOT EXISTS meal_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id UUID REFERENCES meals(id) ON DELETE CASCADE,
  rating INT CHECK (rating BETWEEN 1 AND 5),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ── Snap Scans ──
CREATE TABLE IF NOT EXISTS snap_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  result JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ── Meal Plans ──
CREATE TABLE IF NOT EXISTS meal_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_data JSONB NOT NULL,
  grocery_have TEXT[],
  grocery_need JSONB,
  duration INT,
  preferences JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);


-- ══════════════════════════════════════════════════
-- Row Level Security
-- ══════════════════════════════════════════════════

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_store_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE snap_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;

-- Profiles: users own their profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Food Store: users own their items
CREATE POLICY "Users own food items" ON food_store_items
  FOR ALL USING (auth.uid() = user_id);

-- Meals: users own their meals
CREATE POLICY "Users own meals" ON meals
  FOR ALL USING (auth.uid() = user_id);

-- Feedback: users own their feedback
CREATE POLICY "Users own feedback" ON meal_feedback
  FOR ALL USING (auth.uid() = user_id);

-- Snap scans: users own their scans
CREATE POLICY "Users own scans" ON snap_scans
  FOR ALL USING (auth.uid() = user_id);

-- Meal plans: users own their plans
CREATE POLICY "Users own plans" ON meal_plans
  FOR ALL USING (auth.uid() = user_id);


-- ══════════════════════════════════════════════════
-- Indexes for common queries
-- ══════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS idx_food_store_user ON food_store_items(user_id);
CREATE INDEX IF NOT EXISTS idx_meals_user_date ON meals(user_id, logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_meal_feedback_user ON meal_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_snap_scans_user ON snap_scans(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_meal_plans_user ON meal_plans(user_id, created_at DESC);
