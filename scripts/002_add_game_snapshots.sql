-- Create game_snapshots table for game state persistence
CREATE TABLE IF NOT EXISTS public.game_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  game_state JSONB NOT NULL,
  round INTEGER NOT NULL DEFAULT 1,
  hand INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.game_snapshots ENABLE ROW LEVEL SECURITY;

-- RLS policies for game_snapshots
CREATE POLICY "players_can_view_snapshots_of_their_games" ON public.game_snapshots 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.game_sessions 
      WHERE id = game_snapshots.game_id 
      AND (player1_id = auth.uid() OR player2_id = auth.uid())
    )
  );

-- Create player_stats table for tracking game statistics
CREATE TABLE IF NOT EXISTS public.player_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  games_played INTEGER DEFAULT 0,
  games_won INTEGER DEFAULT 0,
  total_score INTEGER DEFAULT 0,
  best_envido INTEGER DEFAULT 0,
  trucos_won INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(player_id)
);

ALTER TABLE public.player_stats ENABLE ROW LEVEL SECURITY;

-- RLS policies for player_stats
CREATE POLICY "players_can_view_own_stats" ON public.player_stats 
  FOR SELECT USING (auth.uid() = player_id);

CREATE POLICY "players_can_update_own_stats" ON public.player_stats 
  FOR UPDATE USING (auth.uid() = player_id);

CREATE POLICY "players_can_insert_own_stats" ON public.player_stats 
  FOR INSERT WITH CHECK (auth.uid() = player_id);

-- Function to update player stats when a game finishes
CREATE OR REPLACE FUNCTION public.update_player_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Only update stats when game status changes to 'finished'
  IF NEW.status = 'finished' AND OLD.status != 'finished' THEN
    -- Update stats for both players
    INSERT INTO public.player_stats (player_id, games_played, games_won)
    VALUES (NEW.player1_id, 1, CASE WHEN NEW.winner_id = NEW.player1_id THEN 1 ELSE 0 END)
    ON CONFLICT (player_id) 
    DO UPDATE SET 
      games_played = player_stats.games_played + 1,
      games_won = player_stats.games_won + CASE WHEN NEW.winner_id = NEW.player1_id THEN 1 ELSE 0 END,
      updated_at = NOW();

    IF NEW.player2_id IS NOT NULL THEN
      INSERT INTO public.player_stats (player_id, games_played, games_won)
      VALUES (NEW.player2_id, 1, CASE WHEN NEW.winner_id = NEW.player2_id THEN 1 ELSE 0 END)
      ON CONFLICT (player_id) 
      DO UPDATE SET 
        games_played = player_stats.games_played + 1,
        games_won = player_stats.games_won + CASE WHEN NEW.winner_id = NEW.player2_id THEN 1 ELSE 0 END,
        updated_at = NOW();
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for updating player stats
DROP TRIGGER IF EXISTS update_player_stats_trigger ON public.game_sessions;
CREATE TRIGGER update_player_stats_trigger
  AFTER UPDATE ON public.game_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_player_stats();

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_game_snapshots_game_id ON public.game_snapshots(game_id);
CREATE INDEX IF NOT EXISTS idx_game_snapshots_created_at ON public.game_snapshots(created_at);
CREATE INDEX IF NOT EXISTS idx_player_stats_player_id ON public.player_stats(player_id);
