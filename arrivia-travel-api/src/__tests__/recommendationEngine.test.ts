import { generate } from "../services/recommendationEngine.js";
import type { Member, PartnerConfig } from "../types/index.js";

const silverMember: Member = {
  id: "test-silver",
  loyaltyTier: "Silver",
  travelHistory: [
    { destination: "Las Vegas", offerType: "flight_domestic", date: "2025-12-01" },
    { destination: "Miami", offerType: "hotel", date: "2025-11-01" },
  ],
  partnerId: "test-partner",
};

const goldMember: Member = {
  id: "test-gold",
  loyaltyTier: "Gold",
  travelHistory: [],
  partnerId: "test-partner",
};

const platinumMember: Member = {
  id: "test-platinum",
  loyaltyTier: "Platinum",
  travelHistory: [],
  partnerId: "test-partner",
};

const openConfig: PartnerConfig = {
  partnerId: "test-partner",
  maxRecommendations: null,
  excludedOfferTypes: [],
};

describe("recommendationEngine.generate", () => {
  describe("tier-based offer type eligibility", () => {
    it("Silver members only receive domestic flights and hotels", () => {
      const results = generate(silverMember, openConfig);
      const types = new Set(results.map((r) => r.offerType));
      expect(types.has("flight_domestic")).toBe(true);
      expect(types.has("hotel")).toBe(true);
      expect(types.has("flight_international")).toBe(false);
      expect(types.has("car_rental")).toBe(false);
      expect(types.has("cruise")).toBe(false);
    });

    it("Gold members receive domestic flights, international flights, hotels, and car rentals but not cruises", () => {
      const results = generate(goldMember, openConfig);
      const types = new Set(results.map((r) => r.offerType));
      expect(types.has("flight_domestic")).toBe(true);
      expect(types.has("flight_international")).toBe(true);
      expect(types.has("hotel")).toBe(true);
      expect(types.has("car_rental")).toBe(true);
      expect(types.has("cruise")).toBe(false);
    });

    it("Platinum members receive all offer types including cruises", () => {
      const results = generate(platinumMember, openConfig);
      const types = new Set(results.map((r) => r.offerType));
      expect(types.has("cruise")).toBe(true);
    });
  });

  describe("partner rule enforcement", () => {
    it("caps results at maxRecommendations when set to a non-null value", () => {
      const cappedConfig: PartnerConfig = { ...openConfig, maxRecommendations: 3 };
      const results = generate(platinumMember, cappedConfig);
      expect(results.length).toBe(3);
    });

    it("returns all results when maxRecommendations is null", () => {
      const results = generate(platinumMember, openConfig);
      expect(results.length).toBeGreaterThan(3);
    });

    it("excludes all recommendations of types listed in excludedOfferTypes", () => {
      const noCruise: PartnerConfig = { ...openConfig, excludedOfferTypes: ["cruise"] };
      const results = generate(platinumMember, noCruise);
      expect(results.every((r) => r.offerType !== "cruise")).toBe(true);
    });
  });

  describe("confidence scoring", () => {
    it("assigns high confidence when destination AND offerType both match travel history", () => {
      const results = generate(silverMember, openConfig);
      const match = results.find(
        (r) => r.destination === "Las Vegas" && r.offerType === "flight_domestic"
      );
      expect(match?.confidence).toBe("high");
    });

    it("assigns medium confidence when offerType matches history but destination does not", () => {
      const results = generate(silverMember, openConfig);
      // Silver member flew domestic to Las Vegas; Chicago is a different destination with same offerType
      const match = results.find(
        (r) => r.destination === "Chicago" && r.offerType === "flight_domestic"
      );
      expect(match?.confidence).toBe("medium");
    });

    it("assigns medium confidence when destination matches history but offerType does not", () => {
      // Silver member stayed at a hotel in Miami; a domestic flight to Miami should be medium (destination match, different type)
      const results = generate(silverMember, openConfig);
      const match = results.find(
        (r) => r.destination === "Miami" && r.offerType === "flight_domestic"
      );
      expect(match?.confidence).toBe("medium");
    });

    it("assigns low confidence when neither destination nor offerType matches travel history", () => {
      const noHistoryMember: Member = { ...silverMember, travelHistory: [] };
      const results = generate(noHistoryMember, openConfig);
      expect(results.every((r) => r.confidence === "low")).toBe(true);
    });

    it("sorts results with high confidence first, then medium, then low", () => {
      const results = generate(silverMember, openConfig);
      const order = { high: 0, medium: 1, low: 2 };
      for (let i = 1; i < results.length; i++) {
        expect(order[results[i].confidence]).toBeGreaterThanOrEqual(
          order[results[i - 1].confidence]
        );
      }
    });
  });
});
