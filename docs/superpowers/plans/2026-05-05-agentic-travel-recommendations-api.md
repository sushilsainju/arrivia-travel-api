# Agentic Travel Recommendations API — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a TypeScript MCP server that exposes a single `get_recommendations` tool for AI agents to fetch personalized, partner-rule-filtered travel recommendations for arrivia members.

**Architecture:** One Node.js 20 process on stdio transport using `@modelcontextprotocol/sdk`. A tool handler delegates to three service files (memberService, partnerConfigService, recommendationEngine); Phase 1 services read from in-memory mock fixtures. Swapping mocks for real HTTP clients in Phase 2 is a single-file change per service.

**Tech Stack:** TypeScript 5, Node.js 20, `@modelcontextprotocol/sdk ^1.0.0`, `zod ^3.22`, Jest 29 + ts-jest (ESM mode)

---

## File Map

| File | Responsibility |
|------|---------------|
| `arrivia-travel-api/package.json` | Dependencies, scripts, ESM config |
| `arrivia-travel-api/tsconfig.json` | TypeScript compiler options |
| `arrivia-travel-api/jest.config.ts` | Jest ESM + ts-jest config |
| `arrivia-travel-api/Dockerfile` | Production container |
| `arrivia-travel-api/README.md` | Local run guide, architecture, 4-week plan |
| `arrivia-travel-api/src/types/index.ts` | Shared interfaces: Member, PartnerConfig, Recommendation |
| `arrivia-travel-api/src/mocks/memberData.ts` | 4 fixture members across Silver/Gold/Platinum tiers |
| `arrivia-travel-api/src/mocks/partnerConfig.ts` | 3 fixture partners covering cap and exclusion variants |
| `arrivia-travel-api/src/services/memberService.ts` | `getMember(memberId)` → `Member \| null` |
| `arrivia-travel-api/src/services/partnerConfigService.ts` | `getConfig(partnerId)` → `PartnerConfig` (fail-open) |
| `arrivia-travel-api/src/services/recommendationEngine.ts` | `generate(member, config)` → `Recommendation[]` |
| `arrivia-travel-api/src/tools/getRecommendations.ts` | Tool handler: orchestrates services, shapes MCP result |
| `arrivia-travel-api/src/index.ts` | MCP server entry: registers tool, starts stdio transport |
| `arrivia-travel-api/src/__tests__/recommendationEngine.test.ts` | Engine unit tests: tier logic, exclusions, cap, confidence |
| `arrivia-travel-api/src/__tests__/partnerConfigService.test.ts` | Fallback behavior when partner config is missing |
| `arrivia-travel-api/src/__tests__/getRecommendations.test.ts` | End-to-end tool handler tests with real mocks |

---

## Task 1: Project Scaffold

**Files:**
- Create: `arrivia-travel-api/package.json`
- Create: `arrivia-travel-api/tsconfig.json`
- Create: `arrivia-travel-api/jest.config.ts`

- [ ] **Step 1: Create the project directory and package.json**

```bash
mkdir -p /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
```

Create `arrivia-travel-api/package.json`:

```json
{
  "name": "arrivia-travel-api",
  "version": "1.0.0",
  "description": "Agentic Travel Recommendations MCP Server for arrivia",
  "type": "module",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "dev": "tsx src/index.ts",
    "test": "node --experimental-vm-modules node_modules/.bin/jest",
    "test:watch": "node --experimental-vm-modules node_modules/.bin/jest --watch",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.0.0",
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "@types/jest": "^29.5.0",
    "@types/node": "^20.0.0",
    "jest": "^29.7.0",
    "ts-jest": "^29.1.0",
    "tsx": "^4.0.0",
    "typescript": "^5.3.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

Create `arrivia-travel-api/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "sourceMap": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Create jest.config.ts**

Create `arrivia-travel-api/jest.config.ts`:

```typescript
import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest/presets/default-esm",
  testEnvironment: "node",
  testMatch: ["**/src/__tests__/**/*.test.ts"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  extensionsToTreatAsEsm: [".ts"],
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      { useESM: true },
    ],
  },
};

export default config;
```

- [ ] **Step 4: Install dependencies**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm install
```

Expected: `node_modules/` populated, no errors.

- [ ] **Step 5: Create src directory structure**

```bash
mkdir -p src/__tests__ src/tools src/services src/mocks src/types
```

- [ ] **Step 6: Verify TypeScript compiles (empty src for now)**

Create `arrivia-travel-api/src/types/index.ts` with just a comment placeholder so tsc has something to check:

```typescript
// types defined in Task 2
export {};
```

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm run typecheck
```

Expected: exits 0, no errors.

- [ ] **Step 7: Commit**

```bash
cd /Users/sushil/Documents/Work/2026/provn
git add arrivia-travel-api/
git commit -m "chore: scaffold arrivia-travel-api project"
```

---

## Task 2: Type Definitions

**Files:**
- Modify: `arrivia-travel-api/src/types/index.ts`

- [ ] **Step 1: Write the type definitions**

Replace the contents of `arrivia-travel-api/src/types/index.ts`:

```typescript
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
```

- [ ] **Step 2: Verify types compile**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm run typecheck
```

Expected: exits 0.

- [ ] **Step 3: Commit**

```bash
cd /Users/sushil/Documents/Work/2026/provn
git add arrivia-travel-api/src/types/index.ts
git commit -m "feat: add shared TypeScript interfaces"
```

---

## Task 3: Mock Fixtures

**Files:**
- Create: `arrivia-travel-api/src/mocks/memberData.ts`
- Create: `arrivia-travel-api/src/mocks/partnerConfig.ts`

- [ ] **Step 1: Create member mock data**

Create `arrivia-travel-api/src/mocks/memberData.ts`:

```typescript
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
```

- [ ] **Step 2: Create partner config mock data**

Create `arrivia-travel-api/src/mocks/partnerConfig.ts`:

```typescript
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
```

- [ ] **Step 3: Verify types compile**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm run typecheck
```

Expected: exits 0.

- [ ] **Step 4: Commit**

```bash
cd /Users/sushil/Documents/Work/2026/provn
git add arrivia-travel-api/src/mocks/
git commit -m "feat: add in-memory mock fixtures for members and partner configs"
```

---

## Task 4: Recommendation Engine (TDD)

**Files:**
- Create: `arrivia-travel-api/src/services/recommendationEngine.ts`
- Create: `arrivia-travel-api/src/__tests__/recommendationEngine.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `arrivia-travel-api/src/__tests__/recommendationEngine.test.ts`:

```typescript
import { generate } from "../services/recommendationEngine.js";
import type { Member, PartnerConfig } from "../types/index.js";

const silverMember: Member = {
  id: "test-silver",
  loyaltyTier: "Silver",
  travelHistory: [
    { destination: "Las Vegas", offerType: "flight_domestic", date: "2025-12-01" },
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
```

- [ ] **Step 2: Run tests — expect them to fail**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm test -- --testPathPattern=recommendationEngine
```

Expected: FAIL — `Cannot find module '../services/recommendationEngine.js'`

- [ ] **Step 3: Implement the recommendation engine**

Create `arrivia-travel-api/src/services/recommendationEngine.ts`:

```typescript
import type {
  Member,
  PartnerConfig,
  Recommendation,
  OfferType,
  LoyaltyTier,
  Confidence,
} from "../types/index.js";

const TIER_ELIGIBLE_OFFER_TYPES: Record<LoyaltyTier, OfferType[]> = {
  Silver: ["flight_domestic", "hotel"],
  Gold: ["flight_domestic", "flight_international", "hotel", "car_rental"],
  Platinum: ["flight_domestic", "flight_international", "hotel", "car_rental", "cruise"],
};

const CANDIDATE_DESTINATIONS: Record<OfferType, string[]> = {
  flight_domestic: ["Las Vegas", "Miami", "Chicago", "New York", "Los Angeles", "San Francisco"],
  flight_international: ["London", "Paris", "Tokyo", "Rome", "Sydney", "Dubai"],
  hotel: ["New York", "Paris", "Tokyo", "Maldives", "Barcelona"],
  car_rental: ["Chicago", "Los Angeles", "Miami", "Denver"],
  cruise: ["Caribbean", "Mediterranean", "Alaska", "Norwegian Fjords"],
};

function getConfidence(destination: string, offerType: OfferType, member: Member): Confidence {
  const exactMatch = member.travelHistory.some(
    (b) => b.destination === destination && b.offerType === offerType
  );
  if (exactMatch) return "high";

  const partialMatch = member.travelHistory.some(
    (b) => b.destination === destination || b.offerType === offerType
  );
  if (partialMatch) return "medium";

  return "low";
}

function buildReason(
  destination: string,
  offerType: OfferType,
  tier: LoyaltyTier,
  confidence: Confidence
): string {
  const readableType = offerType.replace("_", " ");
  if (confidence === "high") {
    return `You've traveled to ${destination} before — we think you'd enjoy another ${readableType} there.`;
  }
  if (confidence === "medium") {
    return `Based on your travel history, ${destination} looks like a great match for a ${readableType}.`;
  }
  return `Available to ${tier} members — ${destination} is a popular ${readableType} destination.`;
}

export function generate(member: Member, partnerConfig: PartnerConfig): Recommendation[] {
  const eligibleTypes = TIER_ELIGIBLE_OFFER_TYPES[member.loyaltyTier];
  const allowedTypes = eligibleTypes.filter(
    (t) => !partnerConfig.excludedOfferTypes.includes(t)
  );

  const candidates: Recommendation[] = [];

  for (const offerType of allowedTypes) {
    for (const destination of CANDIDATE_DESTINATIONS[offerType]) {
      const confidence = getConfidence(destination, offerType, member);
      candidates.push({
        destination,
        offerType,
        reason: buildReason(destination, offerType, member.loyaltyTier, confidence),
        confidence,
      });
    }
  }

  const confidenceOrder: Record<Confidence, number> = { high: 0, medium: 1, low: 2 };
  candidates.sort((a, b) => confidenceOrder[a.confidence] - confidenceOrder[b.confidence]);

  const cap = partnerConfig.maxRecommendations;
  return cap !== null ? candidates.slice(0, cap) : candidates;
}
```

- [ ] **Step 4: Run tests — expect them to pass**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm test -- --testPathPattern=recommendationEngine
```

Expected: PASS — all 8 tests green.

- [ ] **Step 5: Commit**

```bash
cd /Users/sushil/Documents/Work/2026/provn
git add arrivia-travel-api/src/services/recommendationEngine.ts arrivia-travel-api/src/__tests__/recommendationEngine.test.ts
git commit -m "feat: implement recommendation engine with tier logic, partner rule enforcement, and confidence scoring"
```

---

## Task 5: Partner Config Service (TDD)

**Files:**
- Create: `arrivia-travel-api/src/services/partnerConfigService.ts`
- Create: `arrivia-travel-api/src/__tests__/partnerConfigService.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `arrivia-travel-api/src/__tests__/partnerConfigService.test.ts`:

```typescript
import { getConfig } from "../services/partnerConfigService.js";

describe("partnerConfigService.getConfig", () => {
  it("returns the config for a known partner", () => {
    const config = getConfig("partner-a");
    expect(config.partnerId).toBe("partner-a");
    expect(config.maxRecommendations).toBe(3);
    expect(config.excludedOfferTypes).toEqual([]);
  });

  it("returns safe defaults for an unknown partner instead of throwing", () => {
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
```

- [ ] **Step 2: Run tests — expect them to fail**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm test -- --testPathPattern=partnerConfigService
```

Expected: FAIL — `Cannot find module '../services/partnerConfigService.js'`

- [ ] **Step 3: Implement the partner config service**

Create `arrivia-travel-api/src/services/partnerConfigService.ts`:

```typescript
import type { PartnerConfig } from "../types/index.js";
import { MOCK_PARTNER_CONFIGS } from "../mocks/partnerConfig.js";

const DEFAULT_CONFIG = {
  maxRecommendations: null,
  excludedOfferTypes: [],
} as const;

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
  return config;
}
```

- [ ] **Step 4: Run tests — expect them to pass**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm test -- --testPathPattern=partnerConfigService
```

Expected: PASS — all 3 tests green.

- [ ] **Step 5: Commit**

```bash
cd /Users/sushil/Documents/Work/2026/provn
git add arrivia-travel-api/src/services/partnerConfigService.ts arrivia-travel-api/src/__tests__/partnerConfigService.test.ts
git commit -m "feat: add partner config service with fail-open default fallback"
```

---

## Task 6: Member Service + Tool Handler (TDD)

**Files:**
- Create: `arrivia-travel-api/src/services/memberService.ts`
- Create: `arrivia-travel-api/src/tools/getRecommendations.ts`
- Create: `arrivia-travel-api/src/__tests__/getRecommendations.test.ts`

- [ ] **Step 1: Write the member service**

Create `arrivia-travel-api/src/services/memberService.ts`:

```typescript
import type { Member } from "../types/index.js";
import { MOCK_MEMBERS } from "../mocks/memberData.js";

export function getMember(memberId: string): Member | null {
  return MOCK_MEMBERS[memberId] ?? null;
}
```

No test file for memberService — it is a pure lookup with no branching logic. Coverage comes from the tool handler integration tests below.

- [ ] **Step 2: Write the failing tool handler tests**

Create `arrivia-travel-api/src/__tests__/getRecommendations.test.ts`:

```typescript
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
```

- [ ] **Step 3: Run tests — expect them to fail**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm test -- --testPathPattern=getRecommendations
```

Expected: FAIL — `Cannot find module '../tools/getRecommendations.js'`

- [ ] **Step 4: Implement the tool handler**

Create `arrivia-travel-api/src/tools/getRecommendations.ts`:

```typescript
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
```

- [ ] **Step 5: Run tests — expect them to pass**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm test -- --testPathPattern=getRecommendations
```

Expected: PASS — all 5 tests green.

- [ ] **Step 6: Run the full test suite**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm test
```

Expected: PASS — all 16 tests green across 3 test files.

- [ ] **Step 7: Commit**

```bash
cd /Users/sushil/Documents/Work/2026/provn
git add arrivia-travel-api/src/services/memberService.ts arrivia-travel-api/src/tools/getRecommendations.ts arrivia-travel-api/src/__tests__/getRecommendations.test.ts
git commit -m "feat: add member service and get_recommendations tool handler"
```

---

## Task 7: MCP Server Entry Point

**Files:**
- Create: `arrivia-travel-api/src/index.ts`

- [ ] **Step 1: Create the MCP server entry point**

Create `arrivia-travel-api/src/index.ts`:

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { handleGetRecommendations } from "./tools/getRecommendations.js";

const server = new McpServer({
  name: "arrivia-travel-recommendations",
  version: "1.0.0",
});

server.tool(
  "get_recommendations",
  "Get personalized travel recommendations for a member based on their loyalty tier, travel history, and partner-specific rules. Returns a ranked list of destinations and offer types the member is eligible for.",
  {
    memberId: z
      .string()
      .min(1)
      .describe("The member's unique identifier (e.g. 'member-silver-1')"),
  },
  async ({ memberId }) => {
    const result = handleGetRecommendations({ memberId });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(
    JSON.stringify({
      level: "info",
      message: "arrivia-travel-recommendations MCP server started",
      transport: "stdio",
    })
  );
}

main().catch((err) => {
  console.error(JSON.stringify({ level: "fatal", message: String(err) }));
  process.exit(1);
});
```

- [ ] **Step 2: Build the project**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm run build
```

Expected: `dist/` directory created, exits 0 with no type errors.

- [ ] **Step 3: Smoke-test the built server starts**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
echo '{}' | node dist/index.js 2>&1 | head -2
```

Expected: JSON log line with `"message": "arrivia-travel-recommendations MCP server started"` on stderr.

- [ ] **Step 4: Test with MCP inspector (manual)**

```bash
npx @modelcontextprotocol/inspector node /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api/dist/index.js
```

Open the URL printed in the terminal. In the inspector UI:
1. Navigate to **Tools** — you should see `get_recommendations` listed with its description.
2. Call it with `{ "memberId": "member-silver-1" }` — expect a JSON response with a `recommendations` array of up to 3 items (partner-a cap).
3. Call it with `{ "memberId": "nonexistent" }` — expect `{ "error": "Member not found", "code": "MEMBER_NOT_FOUND" }`.
4. Call it with `{ "memberId": "member-gold-1" }` — expect no `cruise` offer types in results (partner-b excludes them).

- [ ] **Step 5: Commit**

```bash
cd /Users/sushil/Documents/Work/2026/provn
git add arrivia-travel-api/src/index.ts arrivia-travel-api/dist/
git commit -m "feat: wire MCP server entry point with stdio transport"
```

---

## Task 8: README

**Files:**
- Create: `arrivia-travel-api/README.md`

- [ ] **Step 1: Write the README**

Create `arrivia-travel-api/README.md`:

```markdown
# arrivia-travel-recommendations

An MCP server that gives AI agents personalized travel recommendations for arrivia members. Agents invoke `get_recommendations` with a member ID; the server applies loyalty-tier eligibility and partner-specific rules, then returns a ranked list of destinations and offer types.

## Local Development

**Prerequisites:** Node.js 20+

```bash
npm install
npm run build
```

**Run tests:**

```bash
npm test
```

**Test with the MCP inspector (no AI agent required):**

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

Open the URL printed to your terminal. Under **Tools**, invoke `get_recommendations` with one of these fixture member IDs:

| memberId | Tier | Partner | Cap | Exclusions |
|---|---|---|---|---|
| `member-silver-1` | Silver | partner-a | 3 | none |
| `member-gold-1` | Gold | partner-b | none | cruise |
| `member-platinum-1` | Platinum | partner-c | 5 | none |
| `member-gold-2` | Gold | partner-b | none | cruise |

## Architecture

```
src/index.ts                     ← MCP server (stdio transport)
src/tools/getRecommendations.ts  ← Tool handler (orchestration only, no business logic)
src/services/
  memberService.ts               ← getMember() — mock in Phase 1, HTTP client in Phase 2
  partnerConfigService.ts        ← getConfig() — fail-open: returns safe defaults if partner unknown
  recommendationEngine.ts        ← generate() — tier eligibility, confidence scoring, rule enforcement
src/mocks/
  memberData.ts                  ← Fixture members (replace with real API in Phase 2)
  partnerConfig.ts               ← Fixture partner configs (replace with real API in Phase 2)
src/types/index.ts               ← Shared interfaces
```

The services depend only on their interfaces. Replacing a mock with a real HTTP client in Phase 2 means editing one file — no changes needed in the tool handler or recommendation engine.

## Error Handling Philosophy

MCP tools return errors as structured values — they do not throw. An uncaught exception crashes the stdio process and severs the agent connection.

| Condition | Behavior |
|---|---|
| Unknown `memberId` | Returns `{ error, code: "MEMBER_NOT_FOUND" }` — agent can surface this to the user |
| Partner config unavailable | Logs error, applies safe defaults (no cap, no exclusions), continues |
| Invalid input | MCP SDK schema validation rejects before the handler runs |

**Fail-open on partner config:** A recommendation without partner-specific filtering is better than a broken experience at 2am.

## Four-Week Delivery Plan

### Week 1–2 (this repo — Phase 1)
- [x] MCP server with `get_recommendations` tool
- [x] In-memory mocked member and partner config services
- [x] Recommendation engine: tier logic, partner rule enforcement, confidence scoring
- [x] Jest test suite
- [x] Dockerfile

### Week 3 (Phase 2 — real integrations)
- [ ] Replace `memberService.ts` mock with HTTP client to arrivia's member data API (add circuit breaker; fail with `MEMBER_NOT_FOUND` on timeout)
- [ ] Replace `partnerConfigService.ts` mock with HTTP client to partner config API (fail-open to defaults on error)
- [ ] Add structured JSON logging with correlation IDs per request (CloudWatch / Azure Monitor compatible)
- [ ] Add retry logic with exponential backoff on upstream calls

### Week 4 (Phase 3 — production hardening)
- [ ] HTTP health endpoint (`GET /health`) in the same process for container liveness probes
- [ ] Distributed tracing (AWS X-Ray or Azure App Insights)
- [ ] Load baseline with k6 — establish p99 latency target before Phase 2 goes live
- [ ] CI/CD pipeline: lint → typecheck → test → build → push container image
- [ ] On-call runbook: three named failure modes, escalation path, rollback procedure

## Running in Docker

```bash
npm run build
docker build -t arrivia-travel-api .
docker run arrivia-travel-api
```

The container reads from stdin and writes to stdout, matching the MCP stdio transport protocol. In production, the container orchestrator (ECS / AKS) manages the process lifecycle.

## What Comes After Phase 1

- **Authentication:** MCP tool auth spec is still maturing; Phase 3 adds auth once the spec stabilises
- **Caching:** Add after real HTTP latency is measured in Phase 2 — premature caching adds complexity before we know what's slow
- **Composable tools:** `get_member_profile` and `get_partner_rules` as separate MCP tools (Phase 2) — the internal service layer is already decomposed to support this with no changes to the engine
- **Rate limiting:** Handled at the API gateway layer in production, not in the MCP server process
```

- [ ] **Step 2: Commit**

```bash
cd /Users/sushil/Documents/Work/2026/provn
git add arrivia-travel-api/README.md
git commit -m "docs: add README with architecture, local run guide, and 4-week delivery plan"
```

---

## Task 9: Dockerfile + Final Build Verification

**Files:**
- Create: `arrivia-travel-api/Dockerfile`
- Create: `arrivia-travel-api/.dockerignore`

- [ ] **Step 1: Create the Dockerfile**

Create `arrivia-travel-api/Dockerfile`:

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
CMD ["node", "dist/index.js"]
```

- [ ] **Step 2: Create .dockerignore**

Create `arrivia-travel-api/.dockerignore`:

```
node_modules
dist
src/__tests__
*.test.ts
jest.config.ts
.env
```

- [ ] **Step 3: Run the full test suite one final time**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm test
```

Expected: PASS — all 16 tests green.

- [ ] **Step 4: Verify production build compiles cleanly**

```bash
cd /Users/sushil/Documents/Work/2026/provn/arrivia-travel-api
npm run build
```

Expected: exits 0, no type errors.

- [ ] **Step 5: Final commit**

```bash
cd /Users/sushil/Documents/Work/2026/provn
git add arrivia-travel-api/Dockerfile arrivia-travel-api/.dockerignore
git commit -m "chore: add Dockerfile with multi-stage build for containerized deployment"
```

---

## Self-Review Checklist

- [x] **Spec coverage:** All five spec deliverables addressed — MCP tool (`get_recommendations`), partner rule enforcement, production reliability (fail-open, structured errors), confidence scoring, 4-week plan in README
- [x] **Placeholder scan:** No TBD, TODO, or vague steps — every step includes actual code or exact commands
- [x] **Type consistency:** `RecommendationResult`, `Member`, `PartnerConfig`, `Recommendation`, `GetRecommendationsInput` defined in Task 2 and used consistently in Tasks 4–7
- [x] **Scope:** Single plan, single implementation unit — no sub-project decomposition needed
