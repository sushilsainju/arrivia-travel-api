import type { PartnerConfig } from "../types/index.js";

export const MOCK_PARTNER_CONFIGS: Record<string, PartnerConfig> = {
  "partner-a": {
    partnerId: "partner-a",
    maxRecommendations: 3,
    excludedOfferTypes: [],
  },
  "partner-b": {
    partnerId: "partner-b",
    maxRecommendations: null,
    excludedOfferTypes: ["cruise"],
  },
  "partner-c": {
    partnerId: "partner-c",
    maxRecommendations: 5,
    excludedOfferTypes: [],
  },
};
