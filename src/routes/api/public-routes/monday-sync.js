import { createFileRoute } from "@tanstack/react-router";
import { waitUntil } from "base44:runtime";
import { isWebhookKey, runWebhookSync, verifyMondayJwt } from "@/lib/monday-webhooks.server";

// Monday calls this from its own servers, so there is no signed-in user: the request is proved by
// Monday's signature or by the secret key in the callback URL. Anything else gets a 401.
export const Route = createFileRoute("/api/public-routes/monday-sync")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        // Two credentials prove a request comes from Monday: the signed JWT (Signing Secret) when
        // Monday sends one, and otherwise the secret key in the callback URL. Either one admits it.
        const authorization = request.headers.get("authorization");
        const signed = authorization ? Boolean(await verifyMondayJwt(authorization)) : false;
        const keyed = isWebhookKey(new URL(request.url).searchParams.get("key"));
        if (!signed && !keyed) {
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