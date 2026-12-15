import { createFileRoute } from "@tanstack/react-router";
import {
  githubEventRecord,
  githubSecret,
  verifyGithubSignature,
} from "@/lib/github-webhooks.server";

// GitHub calls this from its own servers, so there is no signed-in user: the request is proved by
// GitHub's HMAC signature over the raw body. Anything unsigned gets a 401.
export const Route = createFileRoute("/api/public-routes/github-events")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const secret = githubSecret();
        if (!secret) {
          return Response.json({ error: "Webhook secret is not configured" }, { status: 503 });
        }

        const body = await request.text();
        const signature = request.headers.get("x-hub-signature-256");
        if (!(await verifyGithubSignature(secret, body, signature))) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        let payload = {};
        try {
          payload = body ? JSON.parse(body) : {};
        } catch {
          return Response.json({ error: "Invalid JSON body" }, { status: 400 });
        }

        const eventName = request.headers.get("x-github-event") ?? "other";

        // GitHub checks a new webhook with a ping before it sends anything else.
        if (eventName === "ping") return Response.json({ ok: true, zen: payload?.zen ?? "" });

        const record = githubEventRecord(eventName, payload);
        await context.getBase44().asServiceRole.entities.GithubEvent.create(record);
        return Response.json({ ok: true, recorded: record.event_type });
      },
    },
  },
});