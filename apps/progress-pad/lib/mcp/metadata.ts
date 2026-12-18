import { authorizationServerUrl } from "@/lib/mcp/auth";
import { BASE_PATH } from "@/lib/base-path";

export const MCP_PATH = "/mcp";

function origin(request: Request) {
  return new URL(request.url).origin;
}

export function protectedResourceMetadataUrl(request: Request) {
  return `${origin(request)}${BASE_PATH}/.well-known/oauth-protected-resource${BASE_PATH}${MCP_PATH}`;
}

/** RFC 9728 metadata telling MCP clients to sign in through Supabase Auth's OAuth server. */
export function protectedResourceMetadata(request: Request) {
  return {
    resource: `${origin(request)}${BASE_PATH}${MCP_PATH}`,
    authorization_servers: [authorizationServerUrl()],
    bearer_methods_supported: ["header"],
    resource_name: "Progress Pad",
  };
}
