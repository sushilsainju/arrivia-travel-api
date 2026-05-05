import type {
  Member,
  PartnerConfig,
  Recommendation,
  OfferType,
  LoyaltyTier,
  Confidence,
} from "../types/index.js";

const TIER_ELIGIBLE_OFFER_TYPES: Record<LoyaltyTier, OfferType[]> = {
  Silver: ["flight_domestic", "hotel"],
  Gold: ["flight_domestic", "flight_international", "hotel", "car_rental"],
  Platinum: ["flight_domestic", "flight_international", "hotel", "car_rental", "cruise"],
};

const CANDIDATE_DESTINATIONS: Record<OfferType, string[]> = {
  flight_domestic: ["Las Vegas", "Miami", "Chicago", "New York", "Los Angeles", "San Francisco"],
  flight_international: ["London", "Paris", "Tokyo", "Rome", "Sydney", "Dubai"],
  hotel: ["New York", "Paris", "Tokyo", "Maldives", "Barcelona"],
  car_rental: ["Chicago", "Los Angeles", "Miami", "Denver"],
  cruise: ["Caribbean", "Mediterranean", "Alaska", "Norwegian Fjords"],
};

function getConfidence(destination: string, offerType: OfferType, member: Member): Confidence {
  const exactMatch = member.travelHistory.some(
    (b) => b.destination === destination && b.offerType === offerType
  );
  if (exactMatch) return "high";

  const partialMatch = member.travelHistory.some(
    (b) => b.destination === destination || b.offerType === offerType
  );
  if (partialMatch) return "medium";

  return "low";
}

function buildReason(
  destination: string,
  offerType: OfferType,
  tier: LoyaltyTier,
  confidence: Confidence
): string {
  const readableType = offerType.replaceAll("_", " ");
  if (confidence === "high") {
    return `You've traveled to ${destination} before — we think you'd enjoy another ${readableType} there.`;
  }
  if (confidence === "medium") {
    return `Based on your travel history, ${destination} looks like a great match for a ${readableType}.`;
  }
  return `Available to ${tier} members — ${destination} is a popular ${readableType} destination.`;
}

export function generate(member: Member, partnerConfig: PartnerConfig): Recommendation[] {
  const eligibleTypes = TIER_ELIGIBLE_OFFER_TYPES[member.loyaltyTier];
  const allowedTypes = eligibleTypes.filter(
    (t) => !partnerConfig.excludedOfferTypes.includes(t)
  );

  const candidates: Recommendation[] = [];

  for (const offerType of allowedTypes) {
    for (const destination of CANDIDATE_DESTINATIONS[offerType]) {
      const confidence = getConfidence(destination, offerType, member);
      candidates.push({
        destination,
        offerType,
        reason: buildReason(destination, offerType, member.loyaltyTier, confidence),
        confidence,
      });
    }
  }

  const confidenceOrder: Record<Confidence, number> = { high: 0, medium: 1, low: 2 };
  candidates.sort((a, b) => confidenceOrder[a.confidence] - confidenceOrder[b.confidence]);

  const cap = partnerConfig.maxRecommendations;
  return cap !== null ? candidates.slice(0, cap) : candidates;
}
