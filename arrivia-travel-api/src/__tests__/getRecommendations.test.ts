import { handleGetRecommendations } from "../tools/getRecommendations.js";
import type { RecommendationResult } from "../types/index.js";

describe("handleGetRecommendations", () => {
  it("returns recommendations for a valid Silver member", () => {
    const result = handleGetRecommendations({ memberId: "member-silver-1" }) as {
      recommendations: Array<{ offerType: string }>;
    };
    expect(result.recommendations).toBeDefined();
    expect(result.recommendations.length).toBeGreaterThan(0);
  });

  it("returns MEMBER_NOT_FOUND error for an unknown memberId", () => {
    const result = handleGetRecommendations({ memberId: "does-not-exist" }) as {
      error: string;
      code: string;
    };
    expect(result.error).toBe("Member not found");
    expect(result.code).toBe("MEMBER_NOT_FOUND");
  });

  it("respects partner-a cap of 3 for member-silver-1", () => {
    // member-silver-1 belongs to partner-a which caps at maxRecommendations: 3
    const result = handleGetRecommendations({ memberId: "member-silver-1" }) as {
      recommendations: unknown[];
    };
    expect(result.recommendations.length).toBeLessThanOrEqual(3);
  });

  it("excludes cruise offers for member-gold-1 (partner-b excludes cruise)", () => {
    const result = handleGetRecommendations({ memberId: "member-gold-1" }) as {
      recommendations: Array<{ offerType: string }>;
    };
    expect(result.recommendations.every((r) => r.offerType !== "cruise")).toBe(true);
  });

  it("Platinum member receives cruise offers when partner allows them", () => {
    // member-platinum-1 belongs to partner-c which does not exclude cruises
    const result = handleGetRecommendations({ memberId: "member-platinum-1" }) as {
      recommendations: Array<{ offerType: string }>;
    };
    const offerTypes = new Set(result.recommendations.map((r) => r.offerType));
    expect(offerTypes.has("cruise")).toBe(true);
  });
});
