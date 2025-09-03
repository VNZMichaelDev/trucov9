"use client"

import type { Card as TrucoCard } from "@/lib/truco-game"
import { Card } from "@/components/ui/card"

interface TrucoCardProps {
  card: TrucoCard
  onClick?: () => void
  disabled?: boolean
  size?: "small" | "medium" | "large"
}

export function TrucoCardComponent({ card, onClick, disabled = false, size = "medium" }: TrucoCardProps) {
  const sizeClasses = {
    small: "w-16 h-24",
    medium: "w-20 h-30",
    large: "w-24 h-36",
  }

  const getCardImage = (card: TrucoCard) => {
    // Fix suit name for oros (was "oro" in URLs, should be "oros")
    const suitName = card.suit === "oros" ? "oros" : card.suit
    return `/cartas/${suitName}_${card.value}.jpg`
  }

  const getCardName = (card: TrucoCard) => {
    const suitNames = {
      espadas: "Espadas",
      bastos: "Bastos",
      oro: "Oros",
      copas: "Copas",
    }

    const valueNames: { [key: number]: string } = {
      1: "As",
      2: "2",
      3: "3",
      4: "4",
      5: "5",
      6: "6",
      7: "7",
      10: "Sota",
      11: "Caballo",
      12: "Rey",
    }

    return `${valueNames[card.value]} de ${suitNames[card.suit]}`
  }

  return (
    <Card
      className={`${sizeClasses[size]} cursor-pointer transition-all duration-200 hover:scale-105 ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      } card-shadow overflow-hidden bg-white border-2 border-amber-200`}
      onClick={disabled ? undefined : onClick}
    >
      <div className="w-full h-full relative p-1">
        <img
          src={getCardImage(card) || "/placeholder.svg"}
          alt={getCardName(card)}
          className="w-full h-full object-contain rounded-md"
          onError={(e) => {
            const target = e.target as HTMLImageElement
            target.style.display = "none"
            const fallbackDiv = document.createElement("div")
            fallbackDiv.className =
              "w-full h-full bg-amber-100 border-2 border-amber-600 rounded-lg flex flex-col items-center justify-center text-xs"
            fallbackDiv.innerHTML = `
              <div class="font-bold text-lg text-amber-800">${card.value}</div>
              <div class="text-amber-600 font-medium">${card.suit.charAt(0).toUpperCase()}</div>
            `
            target.parentElement!.appendChild(fallbackDiv)
          }}
        />
      </div>
    </Card>
  )
}
