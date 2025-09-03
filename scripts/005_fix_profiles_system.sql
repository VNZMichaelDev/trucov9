-- Recrear tabla profiles para referenciar auth.users correctamente
DROP TABLE IF EXISTS profiles CASCADE;

CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para permitir acceso a perfiles
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Trigger para crear perfil automáticamente cuando se crea usuario
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY definer
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data ->> 'display_name', 'Jugador')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Actualizar foreign keys en otras tablas para usar auth.users
ALTER TABLE game_sessions DROP CONSTRAINT IF EXISTS game_sessions_player1_id_fkey;
ALTER TABLE game_sessions DROP CONSTRAINT IF EXISTS game_sessions_player2_id_fkey;
ALTER TABLE game_sessions DROP CONSTRAINT IF EXISTS game_sessions_winner_id_fkey;

ALTER TABLE game_sessions 
  ADD CONSTRAINT game_sessions_player1_id_fkey 
  FOREIGN KEY (player1_id) REFERENCES auth.users(id);

ALTER TABLE game_sessions 
  ADD CONSTRAINT game_sessions_player2_id_fkey 
  FOREIGN KEY (player2_id) REFERENCES auth.users(id);

ALTER TABLE game_sessions 
  ADD CONSTRAINT game_sessions_winner_id_fkey 
  FOREIGN KEY (winner_id) REFERENCES auth.users(id);

ALTER TABLE game_moves DROP CONSTRAINT IF EXISTS game_moves_player_id_fkey;
ALTER TABLE game_moves 
  ADD CONSTRAINT game_moves_player_id_fkey 
  FOREIGN KEY (player_id) REFERENCES auth.users(id);

ALTER TABLE player_stats DROP CONSTRAINT IF EXISTS player_stats_player_id_fkey;
ALTER TABLE player_stats 
  ADD CONSTRAINT player_stats_player_id_fkey 
  FOREIGN KEY (player_id) REFERENCES auth.users(id);
