export type LoyaltyTier = "Silver" | "Gold" | "Platinum";

export type OfferType =
  | "flight_domestic"
  | "flight_international"
  | "hotel"
  | "car_rental"
  | "cruise";

export type Confidence = "high" | "medium" | "low";

export interface Booking {
  destination: string;
  offerType: OfferType;
  date: string; // ISO date string, e.g. "2025-12-01"
}

export interface Member {
  id: string;
  loyaltyTier: LoyaltyTier;
  travelHistory: Booking[]; // up to last 5 bookings
  partnerId: string;
}

export interface PartnerConfig {
  partnerId: string;
  maxRecommendations: number | null; // null = unlimited
  excludedOfferTypes: OfferType[];
}

export interface Recommendation {
  destination: string;
  offerType: OfferType;
  reason: string;
  confidence: Confidence;
  // high   = destination AND offerType both match a booking in travelHistory
  // medium = offerType OR destination matches travelHistory (but not both)
  // low    = tier-eligible, passes partner rules, no history signal
}

export type RecommendationResult =
  | { recommendations: Recommendation[] }
  | { error: string; code: string };
