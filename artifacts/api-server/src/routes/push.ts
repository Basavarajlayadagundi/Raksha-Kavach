import { Router, type IRouter } from "express";
import webpush from "web-push";
import { db, pushSubscriptionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const SubscribeBody = z.object({
  endpoint: z.string().url(),
  p256dh: z.string(),
  auth: z.string(),
  isSupervisor: z.boolean().optional().default(true),
  label: z.string().optional(),
});

const UnsubscribeBody = z.object({ endpoint: z.string().url() });

router.get("/push/vapid-key", (_req, res): void => {
  const publicKey = process.env["VAPID_PUBLIC_KEY"];
  if (!publicKey) {
    res.status(503).json({ error: "Push notifications not configured" });
    return;
  }
  res.json({ publicKey });
});

router.post("/push/subscribe", async (req, res): Promise<void> => {
  const parsed = SubscribeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid subscription data" });
    return;
  }
  const { endpoint, p256dh, auth, isSupervisor, label } = parsed.data;

  await db
    .insert(pushSubscriptionsTable)
    .values({ endpoint, p256dh, auth, isSupervisor, label })
    .onConflictDoUpdate({
      target: pushSubscriptionsTable.endpoint,
      set: { p256dh, auth, isSupervisor, label },
    });

  res.status(201).json({ ok: true });
});

router.post("/push/unsubscribe", async (req, res): Promise<void> => {
  const parsed = UnsubscribeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  await db
    .delete(pushSubscriptionsTable)
    .where(eq(pushSubscriptionsTable.endpoint, parsed.data.endpoint));
  res.json({ ok: true });
});

export async function sendHighIncidentAlert(payload: {
  title: string;
  body: string;
  location: string;
  tag?: string;
}) {
  const vapidPublic = process.env["VAPID_PUBLIC_KEY"];
  const vapidPrivate = process.env["VAPID_PRIVATE_KEY"];
  const vapidEmail = process.env["VAPID_EMAIL"] ?? "mailto:admin@raksha-kavach.site";

  if (!vapidPublic || !vapidPrivate) return;

  webpush.setVapidDetails(vapidEmail, vapidPublic, vapidPrivate);

  const subscriptions = await db
    .select()
    .from(pushSubscriptionsTable)
    .where(eq(pushSubscriptionsTable.isSupervisor, true));

  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    tag: payload.tag ?? "rk-high-incident",
    requireInteraction: true,
    icon: "/favicon.svg",
    badge: "/favicon.svg",
    data: { url: "/incidents" },
    actions: [{ action: "view", title: "View Incident Log" }],
  });

  await Promise.allSettled(
    subscriptions.map((sub) =>
      webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        message
      ).catch(() => {
        db.delete(pushSubscriptionsTable)
          .where(eq(pushSubscriptionsTable.endpoint, sub.endpoint))
          .catch(() => {});
      })
    )
  );
}

export default router;
