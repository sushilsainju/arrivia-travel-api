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
| Unexpected handler error | Returns `{ error: "...", isError: true }` — MCP error content type |

**Fail-open on partner config:** A recommendation without partner-specific filtering is better than a broken experience at 2am.

## Four-Week Delivery Plan

### Week 1–2 (this repo — Phase 1)
- [x] MCP server with `get_recommendations` tool
- [x] In-memory mocked member and partner config services
- [x] Recommendation engine: tier logic, partner rule enforcement, confidence scoring
- [x] Jest test suite (19 tests across 3 files)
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
