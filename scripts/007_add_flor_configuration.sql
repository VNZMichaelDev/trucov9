-- Agregando columna with_flor a game_sessions
ALTER TABLE game_sessions 
ADD COLUMN with_flor BOOLEAN DEFAULT true;

-- Agregando índice para mejorar búsquedas de matchmaking
CREATE INDEX idx_game_sessions_matchmaking 
ON game_sessions (status, with_flor, player2_id) 
WHERE status = 'waiting' AND player2_id IS NULL;

-- Comentario sobre la nueva funcionalidad
COMMENT ON COLUMN game_sessions.with_flor IS 'Indica si la partida se juega con flor (true) o sin flor (false)';
