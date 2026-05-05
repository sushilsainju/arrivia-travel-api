import type { PartnerConfig } from "../types/index.js";
import { MOCK_PARTNER_CONFIGS } from "../mocks/partnerConfig.js";

import type { OfferType } from "../types/index.js";

const DEFAULT_CONFIG: { maxRecommendations: null; excludedOfferTypes: OfferType[] } = {
  maxRecommendations: null,
  excludedOfferTypes: [],
};

export function getConfig(partnerId: string): PartnerConfig {
  const config = MOCK_PARTNER_CONFIGS[partnerId];
  if (!config) {
    console.error(
      JSON.stringify({
        level: "error",
        message: "Partner config not found, applying safe defaults",
        partnerId,
      })
    );
    return { partnerId, ...DEFAULT_CONFIG };
  }
  return { ...config };
}
