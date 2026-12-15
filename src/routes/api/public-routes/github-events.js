import { createFileRoute } from "@tanstack/react-router";
import {
  findDelivery,
  githubEventRecord,
  githubSecret,
  isMergedPullRequest,
  verifyGithubSignature,
} from "@/lib/github-webhooks.server";

const json = (body, status = 200) => Response.json(body, { status });

// GitHub calls this from its own servers, so there is no signed-in user: the request is proved by
// GitHub's HMAC-SHA256 signature over the raw body. Anything unsigned or tampered with gets a 401.
export const Route = createFileRoute("/api/public-routes/github-events")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const secret = githubSecret();
        if (!secret) return json({ error: "Webhook secret is not configured" }, 503);

        // The signature covers the exact bytes GitHub sent, so read the body as text once.
        const body = await request.text();
        const signature = request.headers.get("x-hub-signature-256");
        if (!(await verifyGithubSignature(secret, body, signature))) {
          return json({ error: "Invalid signature" }, 401);
        }

        const eventName = request.headers.get("x-github-event") ?? "other";
        const deliveryId = String(request.headers.get("x-github-delivery") ?? "").trim();
        if (!deliveryId) return json({ error: "Missing X-GitHub-Delivery header" }, 400);

        const base44 = context.getBase44().asServiceRole;
        const processedAt = () => new Date().toISOString();

        let payload = {};
        try {
          payload = body ? JSON.parse(body) : {};
        } catch {
          // Record the failure before refusing it, so a bad payload is not invisible.
          await base44.entities.GithubEvent.create(
            githubEventRecord(eventName, {}, {
              delivery_id: deliveryId,
              status: "error",
              error: "Invalid JSON body",
              processed_at: processedAt(),
            }),
          );
          return json({ error: "Invalid JSON body" }, 400);
        }

        // GitHub checks a new webhook with a ping before it sends anything else.
        if (eventName === "ping") return json({ ok: true, zen: payload?.zen ?? "" });

        const existing = await findDelivery(base44, deliveryId);
        if (existing) {
          return json({ ok: true, duplicate: true, delivery_id: deliveryId });
        }

        const status = isMergedPullRequest(eventName, payload) ? "processed" : "ignored";
        const record = githubEventRecord(eventName, payload, {
          delivery_id: deliveryId,
          status,
          processed_at: processedAt(),
        });

        try {
          await base44.entities.GithubEvent.create(record);
        } catch (error) {
          return json({ error: error?.message ?? "Could not record delivery" }, 500);
        }

        return json({ ok: true, status, delivery_id: deliveryId });
      },
    },
  },
});