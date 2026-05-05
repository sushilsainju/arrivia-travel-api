# Agentic Travel Recommendations API — Design Spec

**Date:** 2026-05-05  
**Challenge:** Provn #78 — Agentic Software Engineer Skills Challenge (arrivia)  
**Stack:** TypeScript, Node.js 20+, `@modelcontextprotocol/sdk`  
**Scope:** Phase 1 — single engineer, four-week delivery

---

## Problem

arrivia needs an internal service that lets AI agents generate personalized travel recommendations for members, respecting per-partner business rules. The service must be discoverable and invocable via the Model Context Protocol (MCP), enabling AI concierge features that partner brands embed in their booking portals.

Two upstream services exist and must be treated as read-only external dependencies:
- **Member data service** — returns member ID, loyalty tier (Silver/Gold/Platinum), last 5 travel bookings, and partner ID
- **Partner configuration service** — returns per-partner rules (recommendation cap, excluded offer types)

Both are mocked in Phase 1.

---

## Architecture

One Node.js process, stdio MCP transport. Three layers: the MCP tool interface, an orchestrating service layer, and in-memory mocks that are replaced by real HTTP clients in Phase 2.

```
src/
├── index.ts                      # MCP server entry — registers tools, starts stdio listener
├── tools/
│   └── getRecommendations.ts     # Tool definition (input schema, handler, error shaping)
├── services/
│   ├── memberService.ts          # getMember(memberId) → Member
│   ├── partnerConfigService.ts   # getConfig(partnerId) → PartnerConfig
│   └── recommendationEngine.ts  # generate(member, config) → Recommendation[]
├── mocks/
│   ├── memberData.ts             # 4 fixture members across Silver/Gold/Platinum tiers
│   └── partnerConfig.ts         # 3 fixture partners covering cap/exclusion rule variants
└── types/
    └── index.ts                  # Member, PartnerConfig, Recommendation interfaces
```

The services depend only on their own interfaces. Swapping a mock for a real HTTP client in Phase 2 is a single-file change per service, with no impact on the tool handler or recommendation engine.

---

## MCP Tool: `get_recommendations`

**Input schema:**
```json
{
  "memberId": { "type": "string", "description": "The member's unique identifier" }
}
```

**Invocation flow:**
1. MCP SDK validates input against schema (rejects malformed requests before the handler runs)
2. Handler calls `memberService.getMember(memberId)`
3. Handler calls `partnerConfigService.getConfig(member.partnerId)`
4. Handler calls `recommendationEngine.generate(member, partnerConfig)`
5. Returns structured result to the agent

The tool handler orchestrates — it holds no business logic.

---

## Recommendation Engine Logic

**Tier-based candidate selection:**

| Tier | Eligible Offer Types |
|------|---------------------|
| Silver | domestic flights, hotels |
| Gold | international flights, hotels, car rentals |
| Platinum | all of the above + cruise offers |

Candidates are scored by recency of similar bookings in travel history (destinations and offer types the member has booked before rank higher).

**Partner rule enforcement (applied after candidate generation):**
1. Remove any offer types present in `partnerConfig.excludedOfferTypes`
2. If `partnerConfig.maxRecommendations` is non-null, cap the list at that count
3. Return the filtered, ranked list

**Output shape per recommendation:**
```typescript
{
  destination: string;
  offerType: "flight" | "hotel" | "car_rental" | "cruise";
  reason: string;       // human-readable rationale for the agent to relay
  confidence: "high" | "medium" | "low";
}
```

---

## Error Handling

MCP tools return errors as structured results — they do not throw. An uncaught exception crashes the stdio process and severs the agent connection.

| Condition | Behavior |
|-----------|----------|
| Member not found | Return `{ error: "Member not found", code: "MEMBER_NOT_FOUND" }` |
| Partner config unavailable | Log failure, apply safe defaults (`maxRecommendations: null`, `excludedOfferTypes: []`), continue |
| Invalid/missing `memberId` | MCP SDK schema validation rejects before handler runs |

**Fail-open on partner config:** A degraded recommendation (no partner-specific filtering) is better than a broken one at 2am. The safe default never over-restricts (it applies no caps, no exclusions), so the worst case is a slightly less tailored result — not a broken experience.

---

## Testing

**Framework:** Jest

| File | What it covers |
|------|----------------|
| `recommendationEngine.test.ts` | Tier selection, exclusion filtering, cap enforcement — pure functions, no I/O |
| `partnerConfigService.test.ts` | Fallback behavior when config is missing |
| `getRecommendations.test.ts` | End-to-end tool handler with mocked services injected |

Manual testing uses `npx @modelcontextprotocol/inspector` — no AI agent required to verify tool discovery and invocation locally.

---

## Four-Week Delivery Plan

### Ships in Week 1–2 (Phase 1 — this repo)
- MCP server scaffolding with `@modelcontextprotocol/sdk`
- `get_recommendations` tool with full input validation
- In-memory mocked member and partner config services
- Recommendation engine with tier logic and partner rule enforcement
- Jest test suite covering engine logic, fallback behavior, and tool handler
- README with local run instructions and MCP inspector walkthrough
- Dockerfile for containerized deployment

### Week 3 (Phase 2 — real integrations)
- Replace mocked member service with real HTTP client to arrivia's member data API
- Replace mocked partner config service with real HTTP client
- Add structured logging (JSON, correlation IDs on every request) for CloudWatch/Azure Monitor
- Circuit breaker on upstream HTTP calls (fail-open to defaults on partner config, fail with structured error on member service)

### Week 4 (Phase 3 — production hardening)
- HTTP health endpoint in the same process (`GET /health`) for container orchestrator liveness probes
- Distributed tracing instrumentation (AWS X-Ray or Azure App Insights)
- Load and latency baseline with k6
- CI/CD pipeline: lint → test → build → push container image
- Runbook: on-call playbook covering the three named failure modes

---

## Production Considerations

**On-call design decisions made in Phase 1:**
- Fail-open on partner config means a config service outage degrades gracefully — agents still get recommendations, just without partner-specific filtering
- Structured error codes (`MEMBER_NOT_FOUND`) let the agent surface a useful message to the end user rather than an opaque failure
- stdio transport is process-isolated — a crash restarts cleanly without affecting other services

**What is deliberately out of scope for Phase 1:**
- Authentication/authorization on the MCP tool (Phase 3 — MCP auth spec is still maturing)
- Caching of member or partner data (Phase 2 — add after real HTTP latency is measured)
- Multiple MCP tools (`get_member_profile`, `get_partner_rules` as composable tools) — Phase 2 once the single unified tool is battle-tested
- Rate limiting (Phase 3 — handled at the API gateway layer once deployed)
