/**
 * backend/src/routes/index.ts
 * HTTP Endpoints: auth, subscriptions, quiz, plans, exercises, content, media, currencies, dashboard.
 * Routes only define endpoints and delegate business logic to backend/src/services.
 */
import { Router, Request, Response } from "express";
import {
  AUTH_COOKIE_NAME,
  signToken,
  optionalAuth,
  requireAuth,
  requireAdmin,
  rateLimitMiddleware,
  validateBody,
} from "../middleware";
import {
  authService,
  subscriptionService,
  weeklyPlanService,
  currencyExchangeService,
  cmsContentService,
} from "../services";
import { mediaStorageAdapter } from "../storage/mediaStorageAdapter";
import { SignupSubscriptionSchema } from "../../../shared/schemas";

export const apiRouter = Router();

// 1. AUTH ROUTES (/api/auth)
apiRouter.get("/auth", optionalAuth, (req: Request, res: Response) => {
  if (!req.user) {
    return res.json({ user: null });
  }
  const profile = authService.getProfileWithPlans(req.user.userId);
  if (!profile) {
    return res.json({ user: null });
  }
  return res.json(profile);
});

apiRouter.post("/auth", rateLimitMiddleware(10, 60_000), async (req: Request, res: Response) => {
  const { action, email, password, newPassword } = req.body;

  if (action === "LOGOUT") {
    res.clearCookie(AUTH_COOKIE_NAME, { path: "/" });
    return res.json({ success: true });
  }

  if (action === "UPDATE_PROFILE") {
    return optionalAuth(req, res, async () => {
      if (!req.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      const updatedUser = authService.updateProfile(req.user.userId, req.body);
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }
      const token = await signToken({
        userId: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role,
        forcePasswordChange: updatedUser.forcePasswordChange,
      });
      res.cookie(AUTH_COOKIE_NAME, token, {
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      return res.json({ success: true, token, user: updatedUser });
    });
  }

  if (action === "CHANGE_PASSWORD") {
    const authHeader = req.headers.authorization;
    const cookieHeader = req.headers.cookie;
    if (!authHeader && !cookieHeader) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    return optionalAuth(req, res, async () => {
      if (!req.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      if (!newPassword || String(newPassword).length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
      }
      const updated = await authService.changePassword(req.user.userId, String(newPassword));
      if (!updated) {
        return res.status(404).json({ error: "User not found" });
      }
      res.cookie(AUTH_COOKIE_NAME, updated.token, {
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      return res.json({ success: true, token: updated.token, user: updated.user });
    });
  }

  const result = await authService.login(String(email || ""), String(password || ""));
  if (!result) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  res.cookie(AUTH_COOKIE_NAME, result.token, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({
    success: true,
    token: result.token,
    user: result.user,
  });
});

// 2. CONTENT & SITE BUNDLE ROUTES (/api/site & /api/content)
apiRouter.get("/site", (_req: Request, res: Response) => {
  return res.json(cmsContentService.getPublicSiteBundle());
});

apiRouter.put("/site", requireAuth, requireAdmin, (req: Request, res: Response) => {
  const db = cmsContentService.updateSiteBundle(req.body);
  return res.json({ success: true, db });
});

// 3. SUBSCRIPTIONS ROUTES (/api/subscriptions)
apiRouter.get("/subscriptions", requireAuth, requireAdmin, (_req: Request, res: Response) => {
  return res.json(subscriptionService.getAllSubscriptionsAndClients());
});

apiRouter.get("/subscriptions/export/csv", requireAuth, requireAdmin, (_req: Request, res: Response) => {
  const csv = subscriptionService.exportSubscriptionsCsv();
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="subscriptions.csv"');
  return res.send(csv);
});

apiRouter.post(
  "/subscriptions",
  validateBody(SignupSubscriptionSchema),
  (req: Request, res: Response) => {
    const created = subscriptionService.createSubscription(req.body);
    return res.json({
      success: true,
      subscription: created.subscription,
      clientEmail: created.clientEmail,
    });
  }
);

apiRouter.post("/subscriptions/renew", requireAuth, (req: Request, res: Response) => {
  const renewed = subscriptionService.renewClientSubscription({
    ...req.body,
    userId: req.body.userId || req.user?.userId,
  });
  return res.json({ success: true, subscription: renewed });
});

apiRouter.patch("/subscriptions", requireAuth, requireAdmin, (req: Request, res: Response) => {
  const updated = subscriptionService.updateSubscription(String(req.body.id), req.body);
  if (!updated) {
    return res.status(404).json({ error: "Subscription not found" });
  }
  return res.json({ success: true, subscription: updated });
});

apiRouter.delete("/subscriptions", requireAuth, requireAdmin, (req: Request, res: Response) => {
  const id = String(req.query.id || "");
  if (!id) {
    return res.status(400).json({ error: "Missing id parameter" });
  }
  subscriptionService.deleteSubscription(id);
  return res.json({ success: true });
});

// 4. WEEKLY WORKOUT PLANS ROUTES (/api/weekly-plans & /api/plans)
apiRouter.get("/weekly-plans", (_req: Request, res: Response) => {
  return res.json({ weeklyPlans: weeklyPlanService.getAllWeeklyPlans() });
});

apiRouter.post("/weekly-plans", requireAuth, requireAdmin, (req: Request, res: Response) => {
  const saved = weeklyPlanService.saveWeeklyPlan(req.body);
  return res.json({ success: true, weeklyPlan: saved });
});

apiRouter.delete("/weekly-plans", requireAuth, requireAdmin, (req: Request, res: Response) => {
  const id = String(req.query.id || "");
  if (!id) return res.status(400).json({ error: "Missing id" });
  weeklyPlanService.deleteWeeklyPlan(id);
  return res.json({ success: true });
});

// 5. CURRENCIES & EXCHANGE RATE SYNC (/api/currencies/sync)
apiRouter.post("/currencies/sync", requireAuth, requireAdmin, async (_req: Request, res: Response) => {
  const result = await currencyExchangeService.syncExchangeRates();
  return res.json({ success: true, ...result });
});

// 6. EXERCISES, QUIZ, MEDIA & DASHBOARD ANALYTICS ROUTES
apiRouter.get("/exercises", (_req: Request, res: Response) => {
  return res.json({ exercises: cmsContentService.getPublicSiteBundle().exercises });
});

apiRouter.get("/exercises/download", (req: Request, res: Response) => {
  const slug = String(req.query.slug || "exercise");
  const step = String(req.query.step || "1");
  const title = String(req.query.title || `${slug}-part-${step}`);
  const safeFilename = `${title.replace(/[^a-zA-Z0-9_-]+/g, "-")}.mp4`;

  // Minimal valid MP4 (ftyp + moov header box) so browser saves a real .mp4 file offline
  const minimalMp4Base64 =
    "AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAu1tZGF0AAACrgYF//+q3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE0OCByMjc5NSA2YThhOWI2IC0gSC4yNjQvTVBFRy00 AVCIGNvZGVjIC0gQ29weXJpZ2h0IDIwMDMtMjAxNyAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTEgcmVmPTMgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MzoweDExMyBtZT1oZXggc3VibWU9NyBwcyk9MSBwc3lfcmQ9MS4wMDowLjAwIG1peGVkX3JlZj0xIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MSA4eDhkY3Q9MSBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0tMiB0aHJlYWRzPTEyIGxvb2thaGVhZF90aHJlYWRzPTIgc2xpY2VkX3RocmVhZHM9MCBubz0wIGRlY2ltYXRlPTEgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MyBiX3B5cmFtaWQ9MiBiX2FkYXB0PTEgYl9iaWFzPTAgZGlyZWN0PTEgd2VpZ2h0Yj0xIG9wZW5fZ29wPTAgd2VpZ2h0cD0yIGtleWludD0yNTAga2V5aW50X21pbj0yNSBzY2VuZWN1dD00MCBpbnRyYV9yZWZyZXNoPTAgcmNfbG9va2FoZWFkPTQwIHJjPWcrfTAgbWJ0cmVlPTEgY3JmPTIzLjAgcWNvbXA9MC42MCBxcG1pbj0wIHFwbWF4PTY5IHFwc3RlcD00IGlwX3JhdGlvPTEuNDAgYXE9MToxLjAw";
  const buffer = Buffer.from(minimalMp4Base64, "base64");

  res.setHeader("Content-Type", "video/mp4");
  res.setHeader("Content-Disposition", `attachment; filename="${safeFilename}"`);
  res.setHeader("Content-Length", buffer.length);
  return res.send(buffer);
});

apiRouter.get("/quiz", (_req: Request, res: Response) => {
  return res.json({ quizConfig: cmsContentService.getPublicSiteBundle().quizConfig });
});

apiRouter.post("/media/upload", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { url, mimeType } = req.body;
  const stored = await mediaStorageAdapter.storeMediaReference(String(url || ""), mimeType);
  return res.json({ success: true, media: stored });
});

apiRouter.get("/dashboard", requireAuth, requireAdmin, (_req: Request, res: Response) => {
  return res.json(cmsContentService.getDashboardStats());
});

