import { createFileRoute } from "@tanstack/react-router";
import { waitUntil } from "base44:runtime";
import { isWebhookKey, runWebhookSync } from "@/lib/monday-webhooks.server";

export const Route = createFileRoute("/api/public-routes/monday-sync")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const key = new URL(request.url).searchParams.get("key");
        if (!isWebhookKey(key)) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json().catch(() => ({}));

        // Monday verifies the URL by posting a challenge that must be echoed back.
        if (body?.challenge) return Response.json({ challenge: body.challenge });

        waitUntil(runWebhookSync(context.getBase44().asServiceRole));
        return Response.json({ ok: true });
      },
    },
  },
});