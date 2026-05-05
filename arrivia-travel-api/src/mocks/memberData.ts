import type { Member } from "../types/index.js";

export const MOCK_MEMBERS: Record<string, Member> = {
  "member-silver-1": {
    id: "member-silver-1",
    loyaltyTier: "Silver",
    travelHistory: [
      { destination: "Las Vegas", offerType: "flight_domestic", date: "2025-12-01" },
      { destination: "Miami", offerType: "hotel", date: "2025-10-15" },
      { destination: "Chicago", offerType: "flight_domestic", date: "2025-08-20" },
    ],
    partnerId: "partner-a",
  },
  "member-gold-1": {
    id: "member-gold-1",
    loyaltyTier: "Gold",
    travelHistory: [
      { destination: "London", offerType: "flight_international", date: "2025-11-10" },
      { destination: "Paris", offerType: "hotel", date: "2025-09-05" },
      { destination: "Tokyo", offerType: "flight_international", date: "2025-07-22" },
      { destination: "Chicago", offerType: "car_rental", date: "2025-06-15" },
    ],
    partnerId: "partner-b",
  },
  "member-platinum-1": {
    id: "member-platinum-1",
    loyaltyTier: "Platinum",
    travelHistory: [
      { destination: "Caribbean", offerType: "cruise", date: "2025-12-20" },
      { destination: "Rome", offerType: "flight_international", date: "2025-10-05" },
      { destination: "Maldives", offerType: "hotel", date: "2025-08-12" },
      { destination: "Dubai", offerType: "flight_international", date: "2025-06-30" },
      { destination: "Sydney", offerType: "hotel", date: "2025-05-15" },
    ],
    partnerId: "partner-c",
  },
  "member-gold-2": {
    id: "member-gold-2",
    loyaltyTier: "Gold",
    travelHistory: [
      { destination: "New York", offerType: "hotel", date: "2025-11-01" },
    ],
    partnerId: "partner-b",
  },
};
