-- Drop existing RLS policies that depend on auth.uid()
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "profiles_delete_own" ON profiles;

DROP POLICY IF EXISTS "game_sessions_select_own" ON game_sessions;
DROP POLICY IF EXISTS "game_sessions_insert_own" ON game_sessions;
DROP POLICY IF EXISTS "game_sessions_update_own" ON game_sessions;

DROP POLICY IF EXISTS "game_moves_select_own" ON game_moves;
DROP POLICY IF EXISTS "game_moves_insert_own" ON game_moves;

DROP POLICY IF EXISTS "game_snapshots_select_own" ON game_snapshots;
DROP POLICY IF EXISTS "game_snapshots_insert_own" ON game_snapshots;

DROP POLICY IF EXISTS "player_stats_select_own" ON player_stats;
DROP POLICY IF EXISTS "player_stats_insert_own" ON player_stats;
DROP POLICY IF EXISTS "player_stats_update_own" ON player_stats;
DROP POLICY IF EXISTS "player_stats_delete_own" ON player_stats;

DROP POLICY IF EXISTS "game_sessions_find_waiting" ON game_sessions;

-- Create new policies for anonymous access (simplified for name-only system)
-- Profiles - allow anonymous users to create and read profiles
CREATE POLICY "profiles_anonymous_access" ON profiles FOR ALL USING (true) WITH CHECK (true);

-- Game sessions - allow anonymous users to create, read and update game sessions
CREATE POLICY "game_sessions_anonymous_access" ON game_sessions FOR ALL USING (true) WITH CHECK (true);

-- Game moves - allow anonymous users to create and read moves
CREATE POLICY "game_moves_anonymous_access" ON game_moves FOR ALL USING (true) WITH CHECK (true);

-- Game snapshots - allow anonymous users to create and read snapshots
CREATE POLICY "game_snapshots_anonymous_access" ON game_snapshots FOR ALL USING (true) WITH CHECK (true);

-- Player stats - allow anonymous users to manage stats
CREATE POLICY "player_stats_anonymous_access" ON player_stats FOR ALL USING (true) WITH CHECK (true);
