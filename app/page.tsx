"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { ArrowLeft, Volume2, VolumeX, Copy, Crown, Users, Clock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  initializeGame,
  playCard,
  cantarEnvido,
  responderEnvido,
  cantarTruco,
  responderTruco,
  hasFlor,
  calculateFlorPoints,
  type GameState as TrucoGameState,
  type Player as TrucoPlayer,
  type EnvidoType,
  type TrucoLevel,
} from "@/lib/truco-game"
import { TrucoCardComponent } from "@/components/truco-card"
import { MatchmakingService, type GameSession, type MatchmakingStatus } from "@/lib/matchmaking"
import { createClient } from "@/lib/supabase/client"

type Player = {
  id: string
  name: string
  isHost: boolean
}

type Room = {
  code: string
  host: string
  players: Player[]
  maxPlayers: 2
  gameMode: 15 | 30
  withFlor: boolean
  status: "waiting" | "playing"
}

export default function TrucoGame() {
  const [playerName, setPlayerName] = useState("")
  const [gameState, setGameState] = useState<
    | "name-entry"
    | "main-menu"
    | "play-menu"
    | "settings"
    | "quick-game"
    | "matchmaking"
    | "rooms"
    | "create-room"
    | "join-room"
    | "room-lobby"
    | "playing"
  >("name-entry")
  const [volume, setVolume] = useState([50])
  const [isMuted, setIsMuted] = useState(false)

  const [matchmakingService, setMatchmakingService] = useState<MatchmakingService | null>(null)
  const [matchmakingStatus, setMatchmakingStatus] = useState<MatchmakingStatus>("idle")
  const [currentGameSession, setCurrentGameSession] = useState<GameSession | null>(null)
  const [opponentName, setOpponentName] = useState<string>("")
  const [playerId, setPlayerId] = useState<string>("") // Initialize playerId as empty string

  const [currentRoom, setCurrentRoom] = useState<Room | null>(null)
  const [roomCode, setRoomCode] = useState("")
  const [joinRoomCode, setJoinRoomCode] = useState("")
  const [selectedGameMode, setSelectedGameMode] = useState<15 | 30 | null>(null)
  const [trucoGame, setTrucoGame] = useState<TrucoGameState | null>(null)
  const [showEnvidoButtons, setShowEnvidoButtons] = useState(false)
  const [showTrucoButtons, setShowTrucoButtons] = useState(false)
  const [waitingForResponse, setWaitingForResponse] = useState(false)
  const [withFlor, setWithFlor] = useState(true) // Por defecto con flor
  const { toast } = useToast()

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      console.log("[v0] Usuario obtenido:", user) // Agregando debug log

      if (user) {
        console.log("[v0] Estableciendo playerId:", user.id) // Agregando debug log
        setPlayerId(user.id)
        // Obtener el display_name del perfil
        const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", user.id).single()

        console.log("[v0] Perfil obtenido:", profile) // Agregando debug log

        if (profile) {
          setPlayerName(profile.display_name)
        }
      } else {
        console.log("[v0] No hay usuario, redirigiendo al login") // Agregando debug log
        window.location.href = "/auth/login"
      }
    }

    checkAuth()
  }, [])

  useEffect(() => {
    console.log("[v0] useEffect inicialización - playerId:", playerId, "playerName:", playerName) // Agregando debug log

    if (playerId && playerName && !matchmakingService) {
      console.log("[v0] Creando servicio de matchmaking con playerId:", playerId) // Agregando debug log

      const service = new MatchmakingService(playerId)
      setMatchmakingService(service)

      // Asegurar que el perfil existe antes de continuar
      const initializeProfile = async () => {
        try {
          console.log("[v0] Inicializando perfil para:", playerId, playerName) // Agregando debug log

          // Intentar obtener el perfil existente
          let profile = await service.getProfile()

          if (!profile) {
            // Si no existe, crear uno nuevo
            profile = await service.createProfile(playerName)
          }

          console.log("[v0] Perfil inicializado:", profile)
        } catch (error) {
          console.error("[v0] Error inicializando perfil:", error)
        }
      }

      initializeProfile()
    }
  }, [playerId, playerName, matchmakingService])

  useEffect(() => {
    if (matchmakingService && matchmakingStatus === "searching") {
      matchmakingService.subscribeToGame(
        (gameSession) => {
          setCurrentGameSession(gameSession)
          setMatchmakingStatus("found")

          // Initialize the truco game with real players
          const players: TrucoPlayer[] = [
            { id: playerId, name: playerName, cards: [], score: 0 },
            {
              id: gameSession.player1_id === playerId ? gameSession.player2_id! : gameSession.player1_id,
              name: "Oponente",
              cards: [],
              score: 0,
            },
          ]

          const gameMode = gameSession.game_state?.gameMode || 30
          const newGame = initializeGame(players, gameMode)
          setTrucoGame(newGame)
          setGameState("playing")

          toast({
            title: "¡Partida encontrada!",
            description: "Conectado con otro jugador",
          })
        },
        (gameSession) => {
          setCurrentGameSession(gameSession)
          if (gameSession.game_state) {
            setTrucoGame(gameSession.game_state as TrucoGameState)
          }
        },
      )

      return () => {
        matchmakingService.unsubscribe()
      }
    }
  }, [matchmakingService, matchmakingStatus, playerId, playerName, toast])

  const startQuickMatch = async (targetScore: 15 | 30) => {
    if (!matchmakingService || !playerId) return

    setMatchmakingStatus("searching")
    setGameState("matchmaking")

    try {
      const gameSession = await matchmakingService.findMatch(targetScore, withFlor)
      setCurrentGameSession(gameSession)

      matchmakingService.subscribeToGame(
        (foundGame) => {
          // Game found with real player
          const opponentId = foundGame.player1_id === playerId ? foundGame.player2_id! : foundGame.player1_id
          setOpponentName("Oponente") // Will be updated with real name later

          const players: TrucoPlayer[] = [
            { id: playerId, name: playerName, cards: [], score: 0 },
            { id: opponentId, name: "Oponente", cards: [], score: 0 },
          ]

          const newGame = initializeGame(players, targetScore)
          setTrucoGame(newGame)
          setGameState("playing")
          setMatchmakingStatus("in-game")

          toast({
            title: "¡Partida encontrada!",
            description: `Conectado con otro jugador - ${withFlor ? "Con" : "Sin"} flor`,
          })
        },
        (updatedGame) => {
          // Handle game state updates
          if (updatedGame.game_state) {
            setTrucoGame(updatedGame.game_state as TrucoGameState)
          }
        },
      )

      if (gameSession.status === "playing") {
        // Game found immediately
        const opponentId = gameSession.player1_id === playerId ? gameSession.player2_id! : gameSession.player1_id
        const players: TrucoPlayer[] = [
          { id: playerId, name: playerName, cards: [], score: 0 },
          { id: opponentId, name: "Oponente", cards: [], score: 0 },
        ]

        const newGame = initializeGame(players, targetScore)
        setTrucoGame(newGame)
        setGameState("playing")
        setMatchmakingStatus("in-game")
      } else {
        // Waiting for another player
        toast({
          title: "Buscando oponente...",
          description: "Esperando que otro jugador se una",
        })
      }
    } catch (error) {
      console.error("Error finding match:", error)
      toast({
        title: "Error",
        description: "No se pudo encontrar una partida",
        variant: "destructive",
      })
      setMatchmakingStatus("idle")
      setGameState("main-menu")
    }
  }

  const handleCardPlay = async (cardId: string) => {
    if (!trucoGame || !matchmakingService) return

    const newGameState = playCard(trucoGame, playerId, cardId)
    setTrucoGame(newGameState)

    // Sync game state with opponent
    try {
      await matchmakingService.updateGameState(newGameState)
      await matchmakingService.makeMove("play-card", { cardId })
    } catch (error) {
      console.error("Error syncing move:", error)
    }
  }

  const handleEnvido = async (type: EnvidoType) => {
    if (!trucoGame || !matchmakingService) return

    const newGameState = cantarEnvido(trucoGame, playerId, type)
    setTrucoGame(newGameState)
    setWaitingForResponse(true)

    try {
      await matchmakingService.updateGameState(newGameState)
      await matchmakingService.makeMove("envido", { type })
    } catch (error) {
      console.error("Error syncing envido:", error)
    }
  }

  const handleTruco = async (level: TrucoLevel) => {
    if (!trucoGame || !matchmakingService) return

    const newGameState = cantarTruco(trucoGame, playerId, level)
    setTrucoGame(newGameState)
    setWaitingForResponse(true)

    try {
      await matchmakingService.updateGameState(newGameState)
      await matchmakingService.makeMove("truco", { level })
    } catch (error) {
      console.error("Error syncing truco:", error)
    }
  }

  const handleChallengeResponse = async (accept: boolean) => {
    if (!trucoGame || !matchmakingService) return

    let newGameState: TrucoGameState
    if (trucoGame.envidoType !== "none") {
      newGameState = responderEnvido(trucoGame, playerId, accept)
    } else {
      newGameState = responderTruco(trucoGame, playerId, accept)
    }

    setTrucoGame(newGameState)
    setWaitingForResponse(false)

    try {
      await matchmakingService.updateGameState(newGameState)
      await matchmakingService.makeMove("response", { accept })
    } catch (error) {
      console.error("Error syncing response:", error)
    }
  }

  const cancelMatchmaking = () => {
    if (matchmakingService) {
      matchmakingService.leaveGame()
      matchmakingService.unsubscribe()
    }
    setMatchmakingStatus("idle")
    setCurrentGameSession(null)
    setGameState("quick-game")
  }

  const generateRoomCode = (): string => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    let result = ""
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return result
  }

  const createRoom = () => {
    if (!selectedGameMode) return

    const code = generateRoomCode()
    const room: Room = {
      code,
      host: playerName,
      players: [
        {
          id: "1",
          name: playerName,
          isHost: true,
        },
      ],
      maxPlayers: 2,
      gameMode: selectedGameMode,
      withFlor, // Agregando configuración de flor
      status: "waiting",
    }
    setCurrentRoom(room)
    setRoomCode(code)
    setSelectedGameMode(null)
    setGameState("room-lobby")
  }

  const joinRoom = () => {
    if (joinRoomCode.trim().length === 6) {
      const room: Room = {
        code: joinRoomCode.toUpperCase(),
        host: "Otro Jugador",
        players: [
          { id: "1", name: "Otro Jugador", isHost: true },
          { id: "2", name: playerName, isHost: false },
        ],
        maxPlayers: 2,
        gameMode: 30,
        withFlor: true, // Default with flor
        status: "waiting",
      }
      setCurrentRoom(room)
      setGameState("room-lobby")
    }
  }

  const copyRoomCode = () => {
    if (currentRoom) {
      navigator.clipboard.writeText(currentRoom.code)
      toast({
        title: "Código copiado",
        description: "El código de la sala se copió al portapapeles",
      })
    }
  }

  const leaveRoom = () => {
    setCurrentRoom(null)
    setRoomCode("")
    setJoinRoomCode("")
    setGameState("rooms")
  }

  const handleNameSubmit = () => {
    if (playerName.trim()) {
      setGameState("main-menu")
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleNameSubmit()
    }
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
  }

  if (gameState === "matchmaking") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 sm:p-4"
        style={{
          backgroundImage: "url(/menu.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
          <CardHeader className="text-center px-6 py-6">
            <Button
              variant="outline"
              size="sm"
              onClick={cancelMatchmaking}
              className="absolute left-4 top-4 bg-card/80 border-primary/20 hover:bg-primary/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-2xl font-bold text-primary">BUSCANDO PARTIDA</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 px-6 pb-6">
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center space-x-2">
                <Users className="h-6 w-6 text-primary animate-pulse" />
                <Clock className="h-6 w-6 text-primary animate-pulse" />
              </div>
              <p className="text-lg font-medium">Buscando oponente...</p>
              <p className="text-sm text-muted-foreground">Te conectaremos con otro jugador en unos segundos</p>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-primary h-2 rounded-full animate-pulse w-1/2"></div>
              </div>
            </div>
            <Button onClick={cancelMatchmaking} variant="outline" className="w-full bg-transparent">
              CANCELAR BÚSQUEDA
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (gameState === "playing" && trucoGame) {
    const currentPlayer = trucoGame.players.find((p) => p.id === playerId)!
    const opponentPlayer = trucoGame.players.find((p) => p.id !== playerId)!
    const isPlayerTurn = trucoGame.currentPlayerIndex === trucoGame.players.findIndex((p) => p.id === playerId)
    const playerHasFlor = hasFlor(currentPlayer.cards)

    return (
      <div
        className="min-h-screen p-2"
        style={{
          backgroundImage: "url(/mesa.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        {/* Header with scores and game info */}
        <div className="flex justify-between items-center p-4 bg-card/80 rounded-lg mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (matchmakingService) {
                matchmakingService.leaveGame()
                matchmakingService.unsubscribe()
              }
              setGameState("main-menu")
            }}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">
              Ronda {trucoGame.round} - Mano {trucoGame.hand}
            </div>
            <div className="font-bold">
              {currentPlayer.name}: {currentPlayer.score} | {opponentPlayer.name}: {opponentPlayer.score}
            </div>
            <div className="text-xs text-muted-foreground">Objetivo: {trucoGame.targetScore} puntos</div>
          </div>
          <div className="w-8" />
        </div>

        {/* Opponent cards (face down) */}
        <div className="flex justify-center mb-4">
          <div className="flex space-x-2">
            {opponentPlayer.cards.map((_, index) => (
              <div key={index} className="w-12 h-16 bg-primary rounded-lg border-2 border-primary-foreground" />
            ))}
          </div>
        </div>

        {/* Center area - played cards */}
        <div className="flex-1 flex items-center justify-center mb-4">
          <div className="bg-card/60 rounded-xl p-6 min-h-32 flex items-center justify-center">
            {trucoGame.cardsPlayed.length > 0 ? (
              <div className="flex space-x-4">
                {trucoGame.cardsPlayed.map((play, index) => (
                  <div key={index} className="text-center">
                    <TrucoCardComponent card={play.card} size="medium" />
                    <p className="text-xs mt-1 text-muted-foreground">
                      {play.playerId === playerId ? currentPlayer.name : opponentPlayer.name}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">{isPlayerTurn ? "Tu turno" : `Turno de ${opponentPlayer.name}`}</p>
            )}
          </div>
        </div>

        <div className="mb-4">
          {waitingForResponse && trucoGame.envidoType !== "none" && (
            <div className="flex gap-2 justify-center mb-4">
              <Button onClick={() => handleChallengeResponse(true)} size="sm">
                QUIERO
              </Button>
              <Button onClick={() => handleChallengeResponse(false)} variant="destructive" size="sm">
                NO QUIERO
              </Button>
            </div>
          )}

          {waitingForResponse && trucoGame.trucoLevel !== "none" && trucoGame.phase === "truco" && (
            <div className="flex gap-2 justify-center mb-4">
              <Button onClick={() => handleChallengeResponse(true)} size="sm">
                QUIERO
              </Button>
              <Button onClick={() => handleChallengeResponse(false)} variant="destructive" size="sm">
                NO QUIERO
              </Button>
            </div>
          )}

          {trucoGame.phase === "envido" && !waitingForResponse && isPlayerTurn && (
            <div className="flex flex-wrap gap-2 justify-center mb-4">
              {!showEnvidoButtons ? (
                <>
                  <Button onClick={() => setShowEnvidoButtons(true)} variant="secondary" size="sm">
                    ENVIDO
                  </Button>
                  {playerHasFlor && (
                    <Button
                      onClick={() => {
                        const florPoints = calculateFlorPoints(currentPlayer.cards)
                        toast({
                          title: "Flor",
                          description: `Tienes ${florPoints} puntos de flor`,
                        })
                      }}
                      variant="secondary"
                      size="sm"
                    >
                      FLOR
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <Button onClick={() => handleEnvido("envido")} size="sm">
                    ENVIDO
                  </Button>
                  <Button onClick={() => handleEnvido("real-envido")} size="sm">
                    REAL ENVIDO
                  </Button>
                  <Button onClick={() => handleEnvido("falta-envido")} size="sm">
                    FALTA ENVIDO
                  </Button>
                  <Button onClick={() => setShowEnvidoButtons(false)} variant="outline" size="sm">
                    CANCELAR
                  </Button>
                </>
              )}
            </div>
          )}

          {trucoGame.phase === "truco" && !waitingForResponse && isPlayerTurn && (
            <div className="flex flex-wrap gap-2 justify-center mb-4">
              {!showTrucoButtons ? (
                <Button onClick={() => setShowTrucoButtons(true)} variant="secondary" size="sm">
                  TRUCO
                </Button>
              ) : (
                <>
                  {trucoGame.trucoLevel === "none" && (
                    <Button onClick={() => handleTruco("truco")} size="sm">
                      TRUCO
                    </Button>
                  )}
                  {trucoGame.trucoLevel === "truco" && (
                    <Button onClick={() => handleTruco("retruco")} size="sm">
                      RETRUCO
                    </Button>
                  )}
                  {trucoGame.trucoLevel === "retruco" && (
                    <Button onClick={() => handleTruco("vale4")} size="sm">
                      VALE 4
                    </Button>
                  )}
                  <Button onClick={() => setShowTrucoButtons(false)} variant="outline" size="sm">
                    CANCELAR
                  </Button>
                </>
              )}
            </div>
          )}

          {waitingForResponse && (
            <div className="text-center mb-4">
              <p className="text-sm text-muted-foreground">Esperando respuesta del oponente...</p>
            </div>
          )}
        </div>

        {/* Player cards */}
        <div className="flex justify-center space-x-2">
          {currentPlayer.cards.map((card) => (
            <TrucoCardComponent
              key={card.id}
              card={card}
              onClick={() => handleCardPlay(card.id)}
              disabled={!isPlayerTurn || waitingForResponse}
              size="large"
            />
          ))}
        </div>

        {/* Game over screen */}
        {trucoGame.gameWinner && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold text-primary">
                  {trucoGame.gameWinner === playerId ? "¡GANASTE!" : "PERDISTE"}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center space-y-4">
                <p>
                  Puntuación final: {currentPlayer.score} - {opponentPlayer.score}
                </p>
                <Button
                  onClick={() => {
                    if (matchmakingService) {
                      matchmakingService.leaveGame()
                      matchmakingService.unsubscribe()
                    }
                    setGameState("main-menu")
                  }}
                  className="w-full"
                >
                  VOLVER AL MENÚ
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    )
  }

  if (gameState === "name-entry") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 sm:p-4"
        style={{
          backgroundImage: "url(/pantalla-inicio.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
          <CardHeader className="text-center px-6 py-6">
            <CardTitle className="text-3xl font-bold text-primary mb-2">TRUCO ARGENTINO</CardTitle>
            <p className="text-muted-foreground">Juego de cartas argentino</p>
          </CardHeader>
          <CardContent className="space-y-6 px-6 pb-6">
            <div className="space-y-2">
              <label htmlFor="playerName" className="text-sm font-medium">
                Ingresa tu nombre:
              </label>
              <Input
                id="playerName"
                type="text"
                placeholder="Tu nombre"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                onKeyPress={handleKeyPress}
                className="text-center text-lg"
                maxLength={20}
              />
            </div>
            <Button onClick={handleNameSubmit} disabled={!playerName.trim()} className="w-full text-lg py-6" size="lg">
              COMENZAR
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (gameState === "settings") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 sm:p-4"
        style={{
          backgroundImage: "url(/menu.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
          <CardHeader className="text-center px-6 py-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGameState("main-menu")}
              className="absolute left-4 top-4 bg-card/80 border-primary/20 hover:bg-primary/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-2xl font-bold text-primary">AJUSTES</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 px-6 pb-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Música de fondo</label>
                <Button variant="ghost" size="sm" onClick={toggleMute} className="p-2">
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </Button>
              </div>
              <div className="space-y-2">
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-muted-foreground">0</span>
                  <Slider
                    value={isMuted ? [0] : volume}
                    onValueChange={setVolume}
                    max={100}
                    step={1}
                    className="flex-1"
                    disabled={isMuted}
                  />
                  <span className="text-sm text-muted-foreground">100</span>
                </div>
                <p className="text-xs text-muted-foreground text-center">Volumen: {isMuted ? 0 : volume[0]}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (gameState === "play-menu") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 sm:p-4"
        style={{
          backgroundImage: "url(/mesa.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
          <CardHeader className="text-center px-6 py-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGameState("main-menu")}
              className="absolute left-4 top-4 bg-card/80 border-primary/20 hover:bg-primary/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-2xl font-bold text-primary">JUGAR</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-6 pb-6">
            <Button onClick={() => setGameState("quick-game")} className="w-full text-lg py-6" size="lg">
              PARTIDA RÁPIDA
            </Button>
            <p className="text-xs text-muted-foreground text-center">Juega contra otro jugador online</p>
            <Button onClick={() => setGameState("rooms")} variant="secondary" className="w-full text-lg py-6" size="lg">
              SALAS
            </Button>
            <p className="text-xs text-muted-foreground text-center">Crea o únete a una sala con amigos</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (gameState === "quick-game") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 sm:p-4"
        style={{
          backgroundImage: "url(/mesa.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
          <CardHeader className="text-center px-6 py-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGameState("play-menu")}
              className="absolute left-4 top-4 bg-card/80 border-primary/20 hover:bg-primary/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-2xl font-bold text-primary">PARTIDA RÁPIDA</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-6 pb-6">
            <div className="text-center space-y-2">
              <p className="text-muted-foreground">Selecciona el puntaje:</p>
            </div>

            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              <p className="text-sm font-medium text-center">Modalidad de juego:</p>
              <div className="flex gap-2">
                <Button
                  onClick={() => setWithFlor(true)}
                  variant={withFlor ? "default" : "outline"}
                  className="flex-1"
                  size="sm"
                >
                  Con Flor
                </Button>
                <Button
                  onClick={() => setWithFlor(false)}
                  variant={!withFlor ? "default" : "outline"}
                  className="flex-1"
                  size="sm"
                >
                  Sin Flor
                </Button>
              </div>
            </div>

            <Button onClick={() => startQuickMatch(15)} className="w-full text-lg py-6" size="lg">
              JUEGO CORTO (15 puntos)
            </Button>
            <Button onClick={() => startQuickMatch(30)} variant="secondary" className="w-full text-lg py-6" size="lg">
              JUEGO LARGO (30 puntos)
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (gameState === "create-room") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 sm:p-4"
        style={{
          backgroundImage: "url(/mesa.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
          <CardHeader className="text-center px-6 py-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGameState("rooms")}
              className="absolute left-4 top-4 bg-card/80 border-primary/20 hover:bg-primary/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-2xl font-bold text-primary">CREAR SALA</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 px-6 pb-6">
            {!selectedGameMode ? (
              <div className="space-y-4">
                <p className="text-sm font-medium text-center mb-4">Selecciona el puntaje:</p>

                <div className="bg-muted/50 rounded-lg p-4 space-y-3 mb-4">
                  <p className="text-sm font-medium text-center">Modalidad de juego:</p>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setWithFlor(true)}
                      variant={withFlor ? "default" : "outline"}
                      className="flex-1"
                      size="sm"
                    >
                      Con Flor
                    </Button>
                    <Button
                      onClick={() => setWithFlor(false)}
                      variant={!withFlor ? "default" : "outline"}
                      className="flex-1"
                      size="sm"
                    >
                      Sin Flor
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  <Button
                    onClick={() => setSelectedGameMode(15)}
                    variant="outline"
                    className="w-full h-16 flex flex-col justify-center"
                  >
                    <span className="text-2xl font-bold">15</span>
                    <span className="text-sm text-muted-foreground">Juego Corto</span>
                  </Button>
                  <Button
                    onClick={() => setSelectedGameMode(30)}
                    variant="outline"
                    className="w-full h-16 flex flex-col justify-center"
                  >
                    <span className="text-2xl font-bold">30</span>
                    <span className="text-sm text-muted-foreground">Juego Largo</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">Configuración:</p>
                  <p className="text-xl font-bold text-primary">
                    {selectedGameMode} puntos ({selectedGameMode === 15 ? "Corto" : "Largo"})
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">{withFlor ? "Con Flor" : "Sin Flor"}</p>
                </div>
                <Button onClick={createRoom} className="w-full text-lg py-6" size="lg">
                  CREAR SALA
                </Button>
                <Button onClick={() => setSelectedGameMode(null)} variant="outline" className="w-full">
                  CAMBIAR CONFIGURACIÓN
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (gameState === "join-room") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 sm:p-4"
        style={{
          backgroundImage: "url(/mesa.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
          <CardHeader className="text-center px-6 py-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGameState("rooms")}
              className="absolute left-4 top-4 bg-card/80 border-primary/20 hover:bg-primary/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-2xl font-bold text-primary">UNIRSE A SALA</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 px-6 pb-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Código de sala:</label>
                <Input
                  type="text"
                  placeholder="Ej: ABC123"
                  value={joinRoomCode}
                  onChange={(e) => setJoinRoomCode(e.target.value.toUpperCase())}
                  className="text-center text-lg tracking-widest"
                  maxLength={6}
                />
              </div>
              <Button onClick={joinRoom} disabled={joinRoomCode.length !== 6} className="w-full text-lg py-6" size="lg">
                UNIRSE
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (gameState === "room-lobby") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 sm:p-4"
        style={{
          backgroundImage: "url(/mesa.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
          <CardHeader className="text-center px-6 py-6">
            <Button
              variant="outline"
              size="sm"
              onClick={leaveRoom}
              className="absolute left-4 top-4 bg-card/80 border-primary/20 hover:bg-primary/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-xl font-bold text-primary">SALA DE ESPERA</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 px-6 pb-6">
            {currentRoom && (
              <>
                <div className="text-center space-y-2">
                  <div className="flex items-center justify-center space-x-2">
                    <span className="text-2xl font-bold tracking-widest">{currentRoom.code}</span>
                    <Button variant="ghost" size="sm" onClick={copyRoomCode}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">2 jugadores • {currentRoom.gameMode} puntos</p>
                </div>

                <div className="space-y-3">
                  <p className="text-sm font-medium">Jugadores ({currentRoom.players.length}/2):</p>
                  <div className="space-y-2">
                    {currentRoom.players.map((player) => (
                      <div key={player.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <div className="flex items-center space-x-2">
                          {player.isHost && <Crown className="h-4 w-4 text-primary" />}
                          <span className="font-medium">{player.name}</span>
                        </div>
                        {player.isHost && <span className="text-xs text-muted-foreground">Anfitrión</span>}
                      </div>
                    ))}

                    {Array.from({ length: 2 - currentRoom.players.length }).map((_, index) => (
                      <div
                        key={`empty-${index}`}
                        className="flex items-center justify-center p-3 bg-muted/50 rounded-lg border-2 border-dashed border-border"
                      >
                        <span className="text-sm text-muted-foreground">Esperando jugador...</span>
                      </div>
                    ))}
                  </div>
                </div>

                {currentRoom.players.length >= 2 && (
                  <Button className="w-full text-lg py-6" size="lg">
                    COMENZAR PARTIDA
                  </Button>
                )}

                {currentRoom.players.length < 2 && (
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Esperando más jugadores para comenzar...</p>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (gameState === "rooms") {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 sm:p-4"
        style={{
          backgroundImage: "url(/mesa.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
          <CardHeader className="text-center px-6 py-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGameState("play-menu")}
              className="absolute left-4 top-4 bg-card/80 border-primary/20 hover:bg-primary/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-2xl font-bold text-primary">SALAS</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-6 pb-6">
            <Button onClick={() => setGameState("create-room")} className="w-full text-lg py-6" size="lg">
              CREAR SALA
            </Button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">o</span>
              </div>
            </div>
            <Button
              onClick={() => setGameState("join-room")}
              variant="secondary"
              className="w-full text-lg py-6"
              size="lg"
            >
              UNIRSE A SALA
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6 sm:p-4"
      style={{
        backgroundImage: "url(/mesa.jpg)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <Card className="w-full max-w-md card-shadow bg-card/90 mx-4">
        <CardHeader className="text-center px-6 py-6">
          <CardTitle className="text-3xl font-bold text-primary mb-2">TRUCO ARGENTINO</CardTitle>
          <p className="text-lg text-muted-foreground">Bienvenido, {playerName}</p>
        </CardHeader>
        <CardContent className="space-y-4 px-6 pb-6">
          <Button onClick={() => setGameState("play-menu")} className="w-full text-lg py-6" size="lg">
            JUGAR
          </Button>
          <Button
            onClick={() => setGameState("settings")}
            variant="secondary"
            className="w-full text-lg py-6"
            size="lg"
          >
            AJUSTES
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
