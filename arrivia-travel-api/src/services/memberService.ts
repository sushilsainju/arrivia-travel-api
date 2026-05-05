import type { Member } from "../types/index.js";
import { MOCK_MEMBERS } from "../mocks/memberData.js";

export function getMember(memberId: string): Member | null {
  return MOCK_MEMBERS[memberId] ?? null;
}
