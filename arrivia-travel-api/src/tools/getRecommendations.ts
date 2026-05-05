import { getMember } from "../services/memberService.js";
import { getConfig } from "../services/partnerConfigService.js";
import { generate } from "../services/recommendationEngine.js";
import type { RecommendationResult } from "../types/index.js";

export interface GetRecommendationsInput {
  memberId: string;
}

export function handleGetRecommendations(input: GetRecommendationsInput): RecommendationResult {
  const member = getMember(input.memberId);
  if (!member) {
    return { error: "Member not found", code: "MEMBER_NOT_FOUND" };
  }

  const partnerConfig = getConfig(member.partnerId);
  const recommendations = generate(member, partnerConfig);

  return { recommendations };
}
