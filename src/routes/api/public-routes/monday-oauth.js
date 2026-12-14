import { createFileRoute } from "@tanstack/react-router";

// OAuth is retired. Old callbacks cannot exchange codes or replace the personal token.
export const Route = createFileRoute("/api/public-routes/monday-oauth")({
  server: {
    handlers: {
      GET: () => Response.redirect("https://pilot-monday-flow.base44.app/integrations", 302),
    },
  },
});