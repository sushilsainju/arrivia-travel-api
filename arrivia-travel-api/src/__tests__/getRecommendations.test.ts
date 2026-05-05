import { handleGetRecommendations } from "../tools/getRecommendations.js";

describe("handleGetRecommendations", () => {
  it("returns recommendations for a valid Silver member", () => {
    const result = handleGetRecommendations({ memberId: "member-silver-1" });
    expect("recommendations" in result).toBe(true);
    if ("recommendations" in result) {
      expect(result.recommendations.length).toBeGreaterThan(0);
    }
  });

  it("returns MEMBER_NOT_FOUND error for an unknown memberId", () => {
    const result = handleGetRecommendations({ memberId: "does-not-exist" });
    expect("error" in result).toBe(true);
    if ("error" in result) {
      expect(result.error).toBe("Member not found");
      expect(result.code).toBe("MEMBER_NOT_FOUND");
    }
  });

  it("respects partner-a cap of 3 for member-silver-1", () => {
    const result = handleGetRecommendations({ memberId: "member-silver-1" });
    if ("recommendations" in result) {
      expect(result.recommendations.length).toBeLessThanOrEqual(3);
    } else {
      fail("Expected recommendations but got an error");
    }
  });

  it("excludes cruise offers for member-gold-1 (partner-b excludes cruise)", () => {
    const result = handleGetRecommendations({ memberId: "member-gold-1" });
    if ("recommendations" in result) {
      expect(result.recommendations.every((r) => r.offerType !== "cruise")).toBe(true);
    } else {
      fail("Expected recommendations but got an error");
    }
  });

  it("Platinum member receives cruise offers when partner allows them", () => {
    const result = handleGetRecommendations({ memberId: "member-platinum-1" });
    if ("recommendations" in result) {
      expect(result.recommendations.length).toBeGreaterThan(0);
      const offerTypes = new Set(result.recommendations.map((r) => r.offerType));
      expect(offerTypes.has("cruise")).toBe(true);
    } else {
      fail("Expected recommendations but got an error");
    }
  });
});
