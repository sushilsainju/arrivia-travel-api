import { getConfig } from "../services/partnerConfigService.js";

describe("partnerConfigService.getConfig", () => {
  it("returns the config for a known partner", () => {
    const config = getConfig("partner-a");
    expect(config.partnerId).toBe("partner-a");
    expect(config.maxRecommendations).toBe(3);
    expect(config.excludedOfferTypes).toEqual([]);
  });

  it("returns safe defaults for an unknown partner instead of throwing", () => {
    expect(() => getConfig("unknown-partner")).not.toThrow();
    const config = getConfig("unknown-partner");
    expect(config.partnerId).toBe("unknown-partner");
    expect(config.maxRecommendations).toBeNull();
    expect(config.excludedOfferTypes).toEqual([]);
  });

  it("preserves exclusions for partner-b", () => {
    const config = getConfig("partner-b");
    expect(config.excludedOfferTypes).toContain("cruise");
  });
});
