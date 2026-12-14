import { createFileRoute } from "@tanstack/react-router";
import { waitUntil } from "base44:runtime";
import { isWebhookKey, runWebhookSync, verifyMondayJwt } from "@/lib/monday-webhooks.server";

// Monday calls this from its own servers, so there is no signed-in user: the shared key in the
// callback URL (read from the secret store) is the credential. Anything else gets a 401.
export const Route = createFileRoute("/api/public-routes/monday-sync")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        // Monday's signature (Signing Secret) is the real check: a request that carries one must
        // verify. The key in the callback URL only covers webhooks Monday sends unsigned.
        const authorization = request.headers.get("authorization");
        const authorized = authorization
          ? Boolean(await verifyMondayJwt(authorization))
          : isWebhookKey(new URL(request.url).searchParams.get("key"));
        if (!authorized) {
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