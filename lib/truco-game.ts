export type Suit = "espadas" | "bastos" | "oros" | "copas"
export type CardValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 10 | 11 | 12

export interface Card {
  suit: Suit
  value: CardValue
  id: string
}

export interface Player {
  id: string
  name: string
  cards: Card[]
  score: number
}

export type GamePhase = "dealing" | "envido" | "flor" | "truco" | "finished"
export type TrucoLevel = "none" | "truco" | "retruco" | "vale4"
export type EnvidoType = "none" | "envido" | "real-envido" | "falta-envido"

export interface GameState {
  players: Player[]
  currentPlayerIndex: number
  phase: GamePhase
  round: number
  hand: number
  cardsPlayed: { playerId: string; card: Card }[]
  trucoLevel: TrucoLevel
  envidoType: EnvidoType
  trucoAccepted: boolean
  envidoAccepted: boolean
  handWinner: string | null
  gameWinner: string | null
  targetScore: 15 | 30
  deck: Card[]
}

// Crear baraja española de 40 cartas (sin 8 ni 9)
export function createDeck(): Card[] {
  const suits: Suit[] = ["espadas", "bastos", "oros", "copas"]
  const values: CardValue[] = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]
  const deck: Card[] = []

  suits.forEach((suit) => {
    values.forEach((value) => {
      deck.push({
        suit,
        value,
        id: `${suit}_${value}`,
      })
    })
  })

  return shuffleDeck(deck)
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

// Jerarquía de cartas para el Truco (de mayor a menor)
export function getTrucoValue(card: Card): number {
  const { suit, value } = card

  // Cartas especiales (más altas)
  if (value === 1 && suit === "espadas") return 14 // As de espadas
  if (value === 1 && suit === "bastos") return 13 // As de bastos
  if (value === 7 && suit === "espadas") return 12 // 7 de espadas
  if (value === 7 && suit === "oros") return 11 // 7 de oros

  // Tres
  if (value === 3) return 10

  // Dos
  if (value === 2) return 9

  // As de oros y copas
  if (value === 1 && (suit === "oros" || suit === "copas")) return 8

  // Rey, Caballo, Sota
  if (value === 12) return 7 // Rey
  if (value === 11) return 6 // Caballo
  if (value === 10) return 5 // Sota

  // 7 de bastos y copas
  if (value === 7 && (suit === "bastos" || suit === "copas")) return 4

  // 6, 5, 4
  if (value === 6) return 3
  if (value === 5) return 2
  if (value === 4) return 1

  return 0
}

// Calcular puntos de Envido
export function calculateEnvidoPoints(cards: Card[]): number {
  const suitGroups: { [key in Suit]: Card[] } = {
    espadas: [],
    bastos: [],
    oros: [],
    copas: [],
  }

  // Agrupar cartas por palo
  cards.forEach((card) => {
    suitGroups[card.suit].push(card)
  })

  let maxPoints = 0

  // Buscar el mejor envido en cada palo
  Object.values(suitGroups).forEach((suitCards) => {
    if (suitCards.length >= 2) {
      // Ordenar cartas por valor de envido (figuras valen 0)
      const envidoValues = suitCards
        .map((card) => {
          if (card.value >= 10) return 0 // Figuras valen 0
          return card.value
        })
        .sort((a, b) => b - a)

      const points = 20 + envidoValues[0] + envidoValues[1]
      maxPoints = Math.max(maxPoints, points)
    } else if (suitCards.length === 1) {
      const cardValue = suitCards[0].value >= 10 ? 0 : suitCards[0].value
      maxPoints = Math.max(maxPoints, cardValue)
    }
  })

  return maxPoints
}

// Verificar si hay Flor (3 cartas del mismo palo)
export function hasFlor(cards: Card[]): boolean {
  const suitCounts: { [key in Suit]: number } = {
    espadas: 0,
    bastos: 0,
    oros: 0,
    copas: 0,
  }

  cards.forEach((card) => {
    suitCounts[card.suit]++
  })

  return Object.values(suitCounts).some((count) => count === 3)
}

// Calcular puntos de Flor
export function calculateFlorPoints(cards: Card[]): number {
  const suitGroups: { [key in Suit]: Card[] } = {
    espadas: [],
    bastos: [],
    oros: [],
    copas: [],
  }

  cards.forEach((card) => {
    suitGroups[card.suit].push(card)
  })

  for (const suitCards of Object.values(suitGroups)) {
    if (suitCards.length === 3) {
      const florValues = suitCards.map((card) => {
        if (card.value >= 10) return 0
        return card.value
      })
      return 20 + florValues.reduce((sum, val) => sum + val, 0)
    }
  }

  return 0
}

// Determinar ganador de una mano
export function getHandWinner(cardsPlayed: { playerId: string; card: Card }[]): string {
  if (cardsPlayed.length === 0) return ""

  let winner = cardsPlayed[0]

  for (let i = 1; i < cardsPlayed.length; i++) {
    const current = cardsPlayed[i]
    if (getTrucoValue(current.card) > getTrucoValue(winner.card)) {
      winner = current
    }
  }

  return winner.playerId
}

// Puntos por diferentes jugadas
export function getTrucoPoints(level: TrucoLevel): number {
  switch (level) {
    case "truco":
      return 2
    case "retruco":
      return 3
    case "vale4":
      return 4
    default:
      return 1
  }
}

export function getEnvidoPoints(type: EnvidoType, targetScore: number, currentScore: number): number {
  switch (type) {
    case "envido":
      return 2
    case "real-envido":
      return 3
    case "falta-envido":
      return Math.max(targetScore - currentScore, 1)
    default:
      return 0
  }
}

// Inicializar nuevo juego
export function initializeGame(players: Player[], targetScore: 15 | 30): GameState {
  const deck = createDeck()
  const gameState: GameState = {
    players: players.map((p) => ({ ...p, cards: [], score: 0 })),
    currentPlayerIndex: 0,
    phase: "dealing",
    round: 1,
    hand: 1,
    cardsPlayed: [],
    trucoLevel: "none",
    envidoType: "none",
    trucoAccepted: false,
    envidoAccepted: false,
    handWinner: null,
    gameWinner: null,
    targetScore,
    deck,
  }

  return dealCards(gameState)
}

// Repartir cartas
export function dealCards(gameState: GameState): GameState {
  const newState = { ...gameState }
  const cardsPerPlayer = 3

  // Repartir 3 cartas a cada jugador
  newState.players.forEach((player, index) => {
    player.cards = newState.deck.slice(index * cardsPerPlayer, (index + 1) * cardsPerPlayer)
  })

  // Remover cartas repartidas del mazo
  newState.deck = newState.deck.slice(newState.players.length * cardsPerPlayer)
  newState.phase = "envido"

  return newState
}

// Jugar una carta
export function playCard(gameState: GameState, playerId: string, cardId: string): GameState {
  const newState = { ...gameState }
  const player = newState.players.find((p) => p.id === playerId)

  if (!player) return gameState

  const cardIndex = player.cards.findIndex((c) => c.id === cardId)
  if (cardIndex === -1) return gameState

  const card = player.cards[cardIndex]
  player.cards.splice(cardIndex, 1)

  newState.cardsPlayed.push({ playerId, card })

  // Si todos jugaron, determinar ganador de la mano
  if (newState.cardsPlayed.length === newState.players.length) {
    const winner = getHandWinner(newState.cardsPlayed)
    newState.handWinner = winner

    // Limpiar cartas jugadas para la siguiente mano
    newState.cardsPlayed = []
    newState.hand++

    // Si es la tercera mano o alguien ganó 2 manos, terminar ronda
    if (newState.hand > 3) {
      newState.round++
      newState.hand = 1
      newState.phase = "dealing"

      // Verificar si alguien ganó el juego
      const winningPlayer = newState.players.find((p) => p.score >= newState.targetScore)
      if (winningPlayer) {
        newState.gameWinner = winningPlayer.id
        newState.phase = "finished"
      } else {
        // Nueva ronda
        newState.deck = createDeck()
        return dealCards(newState)
      }
    }
  } else {
    // Siguiente jugador
    newState.currentPlayerIndex = (newState.currentPlayerIndex + 1) % newState.players.length
  }

  return newState
}

// Cantar Envido
export function cantarEnvido(gameState: GameState, playerId: string, type: EnvidoType): GameState {
  const newState = { ...gameState }
  newState.envidoType = type
  newState.phase = "envido"
  return newState
}

// Aceptar/Rechazar Envido
export function responderEnvido(gameState: GameState, playerId: string, accept: boolean): GameState {
  const newState = { ...gameState }
  newState.envidoAccepted = accept

  if (accept) {
    // Calcular puntos de envido para todos los jugadores
    const envidoScores = newState.players.map((player) => ({
      playerId: player.id,
      points: calculateEnvidoPoints(player.cards),
    }))

    // Encontrar el ganador del envido
    const winner = envidoScores.reduce((prev, current) => (current.points > prev.points ? current : prev))

    // Asignar puntos
    const winnerPlayer = newState.players.find((p) => p.id === winner.playerId)
    if (winnerPlayer) {
      winnerPlayer.score += getEnvidoPoints(newState.envidoType, newState.targetScore, winnerPlayer.score)
    }
  } else {
    // Si rechaza, el cantante gana los puntos base
    const currentPlayer = newState.players[newState.currentPlayerIndex]
    currentPlayer.score += 1
  }

  newState.phase = "truco"
  return newState
}

// Cantar Truco
export function cantarTruco(gameState: GameState, playerId: string, level: TrucoLevel): GameState {
  const newState = { ...gameState }
  newState.trucoLevel = level
  newState.phase = "truco"
  return newState
}

// Aceptar/Rechazar Truco
export function responderTruco(gameState: GameState, playerId: string, accept: boolean): GameState {
  const newState = { ...gameState }
  newState.trucoAccepted = accept

  if (!accept) {
    // Si rechaza, el cantante gana los puntos del nivel anterior
    const currentPlayer = newState.players[newState.currentPlayerIndex]
    const points = newState.trucoLevel === "truco" ? 1 : newState.trucoLevel === "retruco" ? 2 : 3
    currentPlayer.score += points

    // Terminar la mano
    newState.phase = "dealing"
    newState.hand = 1
    newState.round++
  }

  return newState
}
