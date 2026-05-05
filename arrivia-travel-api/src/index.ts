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
    try {
      const result = handleGetRecommendations({ memberId });
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
      };
    } catch (err) {
      return {
        content: [{ type: "text", text: JSON.stringify({ error: String(err) }) }],
        isError: true,
      };
    }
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
  console.error(
    JSON.stringify({
      level: "fatal",
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    })
  );
  process.exit(1);
});
