-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_moves ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_stats ENABLE ROW LEVEL SECURITY;

-- Profiles policies - users can only manage their own profile
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT USING (id = auth.uid());
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (id = auth.uid());
CREATE POLICY "profiles_delete_own" ON profiles FOR DELETE USING (id = auth.uid());

-- Game sessions policies - players can only see games they're part of
CREATE POLICY "game_sessions_select_own" ON game_sessions FOR SELECT 
USING (player1_id = auth.uid() OR player2_id = auth.uid());

CREATE POLICY "game_sessions_insert_own" ON game_sessions FOR INSERT 
WITH CHECK (player1_id = auth.uid());

CREATE POLICY "game_sessions_update_own" ON game_sessions FOR UPDATE 
USING (player1_id = auth.uid() OR player2_id = auth.uid());

-- Game moves policies - players can see moves from their games and insert their own moves
CREATE POLICY "game_moves_select_own" ON game_moves FOR SELECT 
USING (
  game_id IN (
    SELECT id FROM game_sessions 
    WHERE player1_id = auth.uid() OR player2_id = auth.uid()
  )
);

CREATE POLICY "game_moves_insert_own" ON game_moves FOR INSERT 
WITH CHECK (
  player_id = auth.uid() AND
  game_id IN (
    SELECT id FROM game_sessions 
    WHERE player1_id = auth.uid() OR player2_id = auth.uid()
  )
);

-- Game snapshots policies - players can see snapshots from their games
CREATE POLICY "game_snapshots_select_own" ON game_snapshots FOR SELECT 
USING (
  game_id IN (
    SELECT id FROM game_sessions 
    WHERE player1_id = auth.uid() OR player2_id = auth.uid()
  )
);

CREATE POLICY "game_snapshots_insert_own" ON game_snapshots FOR INSERT 
WITH CHECK (
  game_id IN (
    SELECT id FROM game_sessions 
    WHERE player1_id = auth.uid() OR player2_id = auth.uid()
  )
);

-- Player stats policies - users can only see and manage their own stats
CREATE POLICY "player_stats_select_own" ON player_stats FOR SELECT USING (player_id = auth.uid());
CREATE POLICY "player_stats_insert_own" ON player_stats FOR INSERT WITH CHECK (player_id = auth.uid());
CREATE POLICY "player_stats_update_own" ON player_stats FOR UPDATE USING (player_id = auth.uid());
CREATE POLICY "player_stats_delete_own" ON player_stats FOR DELETE USING (player_id = auth.uid());

-- Allow users to find waiting games (for matchmaking)
CREATE POLICY "game_sessions_find_waiting" ON game_sessions FOR SELECT 
USING (status = 'waiting' AND player2_id IS NULL);
