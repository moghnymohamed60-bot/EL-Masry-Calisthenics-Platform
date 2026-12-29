/**
 * API tests against a real MySQL database and a real (local) SMTP server.
 * TEST_DATABASE_URL must name a database with "test" in it: its content is erased.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import { simpleParser, type ParsedMail } from "mailparser";
import { SMTPServer } from "smtp-server";
import type { ClientAccountBundle, SiteBundle, Subscription } from "../../shared/types";

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "mysql://elmasry:localdev@127.0.0.1:3306/elmasry_test";
if (!new URL(DATABASE_URL).pathname.includes("test")) {
  throw new Error("TEST_DATABASE_URL must point to a database with 'test' in its name");
}

const ADMIN = { email: "admin@example.test", password: "Admin-password-1" };
const PASSWORD = "Client-password-1";
const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), "elmasry-uploads-"));

/** Messages the fake mail server accepted, and how it should answer the next ones. */
const inbox: ParsedMail[] = [];
let rejectWith: number | null = null;
const smtp = new SMTPServer({
  authOptional: true,
  disabledCommands: ["STARTTLS"],
  onRcptTo: (_address, _session, done) =>
    done(rejectWith ? Object.assign(new Error("refused"), { responseCode: rejectWith }) : undefined),
  onData: (stream, _session, done) => {
    simpleParser(stream).then((mail) => {
      inbox.push(mail);
      done();
    }, done);
  },
});

let base = "";
let api: typeof import("../src/storage/prisma");
let jobs: typeof import("../src/jobs/scheduler");
let outbox: typeof import("../src/email/outbox");
let closeServer: () => void;
let ipCounter = 1;

/** A browser-like client: keeps its cookie and has its own address, so rate limits stay separate. */
class Browser {
  cookie = "";
  readonly ip = `10.0.${Math.floor(ipCounter / 250)}.${(ipCounter++ % 250) + 1}`;

  async request(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
    const raw = body instanceof Uint8Array;
    const res = await fetch(base + url, {
      method,
      headers: {
        "x-forwarded-for": this.ip,
        ...(this.cookie && { cookie: this.cookie }),
        ...(body !== undefined && !raw && { "content-type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : raw ? (body as BodyInit) : JSON.stringify(body),
    });
    for (const line of res.headers.getSetCookie()) this.cookie = line.split(";")[0];
    const text = await res.text();
    let data: any = text;
    try {
      data = JSON.parse(text);
    } catch {
      // Not every answer is JSON.
    }
    return { status: res.status, headers: res.headers, data, text };
  }
  get = (url: string) => this.request("GET", url);
  post = (url: string, body?: unknown) => this.request("POST", url, body);
  me = async () => (await this.get("/api/auth")).data as ClientAccountBundle;
}

const guest = () => new Browser();
let admin: Browser;
let site: SiteBundle;

function signupBody(email: string, extra: object = {}) {
  return {
    clientName: "Sample Client",
    clientPhone: "+201000000000",
    clientEmail: email,
    password: PASSWORD,
    age: 25,
    goal: "First muscle-up",
    quizAnswers: Object.fromEntries(site.quizConfig.questions.map((q) => [q.id, 0])),
    planId: site.pricingPlans[0].id,
    currencyCode: "EGP",
    paymentMethod: "WHATSAPP",
    locale: "en",
    ...extra,
  };
}

async function signUp(email: string, extra: object = {}) {
  const browser = guest();
  const res = await browser.post("/api/subscriptions", signupBody(email, extra));
  assert.equal(res.status, 201, res.text);
  return { browser, sub: res.data.subscription as Subscription, user: res.data.user };
}
const patchSub = async (id: string, body: object) => {
  const res = await admin.request("PATCH", "/api/admin/subscriptions", { id, ...body });
  assert.equal(res.status, 200, res.text);
  return res.data.subscription as Subscription;
};
async function mailTo(address: string, subject: RegExp) {
  await outbox.processOutbox();
  await outbox.processOutbox();
  const isMatch = (m: ParsedMail) =>
    (Array.isArray(m.to) ? m.to : [m.to]).some((t) => t?.text.includes(address)) && subject.test(m.subject ?? "");
  return inbox.filter(isMatch);
}

before(async () => {
  await new Promise<void>((resolve) => smtp.listen(0, "127.0.0.1", resolve));
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL,
    JWT_SECRET: "test-only-signing-key-".repeat(3),
    APP_URL: "http://site.test",
    TRUST_PROXY: "1",
    UPLOAD_DIR: uploadDir,
    ADMIN_EMAIL: ADMIN.email,
    ADMIN_PASSWORD: "First-password-1",
    ADMIN_NOTIFY_EMAIL: "",
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: String((smtp.server.address() as AddressInfo).port),
    SMTP_SECURE: "false",
    SMTP_REQUIRE_TLS: "false",
    SMTP_USER: "",
    SMTP_PASS: "",
    MAIL_FROM: "EL Masry <no-reply@site.test>",
    MAIL_REPLY_TO: "coach@site.test",
  });
  execFileSync(process.execPath, ["prisma/cli.cjs", "migrate", "reset", "--force", "--skip-seed", "--skip-generate"], {
    cwd: path.join(__dirname, ".."),
    env: process.env,
    stdio: "pipe",
  });

  api = await import("../src/storage/prisma");
  jobs = await import("../src/jobs/scheduler");
  outbox = await import("../src/email/outbox");
  const { seedContent, ensureAdmin } = await import("../src/seed");
  const { createApp } = await import("../src/app");
  assert.equal(await seedContent(), true);
  assert.equal(await seedContent(), false, "seeding twice changes nothing");
  assert.equal(await ensureAdmin(), "created");
  assert.equal(await ensureAdmin(), "exists");

  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  closeServer = () => {
    server.close();
    server.closeAllConnections();
  };
  site = (await guest().get("/api/site")).data;
});

after(async () => {
  closeServer?.();
  outbox?.closeTransport();
  await api?.prisma.$disconnect();
  await new Promise<void>((resolve) => smtp.close(() => resolve()));
  fs.rmSync(uploadDir, { recursive: true, force: true });
});

beforeEach(() => {
  rejectWith = null;
});

describe("first admin login", () => {
  it("blocks everything until the starting password is changed", async () => {
    admin = guest();
    const login = await admin.post("/api/auth/login", { email: ADMIN.email, password: "First-password-1" });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.forcePasswordChange, true);
    const blocked = await admin.get("/api/admin/subscriptions");
    assert.deepEqual([blocked.status, blocked.data.code], [403, "PASSWORD_CHANGE_REQUIRED"]);

    const wrong = await admin.post("/api/auth/password", { currentPassword: "nope", newPassword: ADMIN.password });
    assert.equal(wrong.data.code, "WRONG_PASSWORD");
    const changed = await admin.post("/api/auth/password", {
      currentPassword: "First-password-1",
      newPassword: ADMIN.password,
    });
    assert.equal(changed.status, 200, changed.text);
    assert.equal((await admin.get("/api/admin/subscriptions")).status, 200);
  });
});

describe("signup", () => {
  it("creates the account, signs in and sends both emails", async () => {
    const { browser, sub, user } = await signUp("new@example.test", { currencyCode: "USD" });
    assert.equal(user.role, "CLIENT");
    assert.equal(user.passwordHash, undefined);
    assert.equal(sub.status, "PENDING");
    assert.equal(sub.startDate, undefined);

    const me = await browser.me();
    assert.equal(me.user.email, "new@example.test");
    assert.equal(me.access.active, false);
    assert.deepEqual(me.weeklyPlans, [], "no plans before activation");

    const [welcome] = await mailTo("new@example.test", /received your coaching request/);
    assert.match(welcome.text!, /https:\/\/wa\.me\/201014173301/);
    assert.equal(welcome.from?.value[0].address, "no-reply@site.test");
    const [notice] = await mailTo(ADMIN.email, /Sample Client/);
    assert.equal(notice.replyTo?.value[0].address, "new@example.test");
  });

  it("ignores prices, scores, levels and roles sent by the browser", async () => {
    const { sub, user } = await signUp("cheat@example.test", {
      displayedAmount: 1, basePriceEgp: 1, exchangeRateUsed: 0.0001, quizScore: 999,
      assessedLevel: "ADVANCED", status: "ACTIVE", role: "ADMIN", libraryAccessGranted: true,
    });
    assert.equal(sub.displayedAmount, site.pricingPlans[0].priceEgp);
    assert.equal(sub.status, "PENDING");
    assert.equal(user.role, "CLIENT");
    assert.equal(user.level, "BEGINNER");
  });

  it("never touches an existing account", async () => {
    const res = await guest().post("/api/subscriptions", signupBody("NEW@example.test", { password: "Attacker-pass-1" }));
    assert.deepEqual([res.status, res.data.code], [409, "EMAIL_TAKEN"]);
    const login = await guest().post("/api/auth/login", { email: "new@example.test", password: PASSWORD });
    assert.equal(login.status, 200);
  });

  it("creates one account when two identical requests race", async () => {
    const results = await Promise.all(
      [1, 2, 3].map(() => guest().post("/api/subscriptions", signupBody("race@example.test")))
    );
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
  });

  it("refuses bad input", async () => {
    for (const bad of [
      { clientEmail: "x" }, { password: "1234567" }, { planId: "missing" }, { currencyCode: "XXX" },
      { quizAnswers: {} }, { paymentMethod: "FAWRY" },
    ]) {
      const res = await guest().post("/api/subscriptions", signupBody("bad@example.test", bad));
      assert.equal(res.status, 400, JSON.stringify(bad));
    }
    assert.equal(await api.prisma.user.count({ where: { email: "bad@example.test" } }), 0);
  });
});

describe("access control", () => {
  it("keeps admin endpoints closed to guests and clients", async () => {
    const { browser } = await signUp("plain@example.test");
    const calls: [string, string, unknown?][] = [
      ["GET", "/api/admin/site"], ["PUT", "/api/admin/site", {}],
      ["GET", "/api/admin/subscriptions"], ["GET", "/api/admin/subscriptions/export"],
      ["PATCH", "/api/admin/subscriptions", { id: "x" }], ["DELETE", "/api/admin/subscriptions/x"],
      ["GET", "/api/admin/clients/x"], ["POST", "/api/admin/weekly-plans", {}],
      ["DELETE", "/api/admin/weekly-plans/x"], ["POST", "/api/admin/currencies/sync"],
      ["GET", "/api/admin/emails"], ["POST", "/api/admin/emails/test"], ["POST", "/api/admin/emails/x/retry"],
    ];
    for (const [method, url, body] of calls) {
      assert.equal((await guest().request(method, url, body)).status, 401, `guest ${method} ${url}`);
      assert.equal((await browser.request(method, url, body)).status, 403, `client ${method} ${url}`);
    }
  });

  it("shows clients only their own data and never the coach's notes", async () => {
    const { browser, sub } = await signUp("private@example.test");
    await patchSub(sub.id, { notes: "internal remark" });
    const res = await browser.get("/api/auth");
    assert.ok(!("clientAccounts" in res.data));
    assert.ok(!res.text.includes("internal remark"));
    assert.ok(!res.text.includes("new@example.test"));
    assert.ok(!res.text.includes("passwordHash"));
    assert.ok(Array.isArray((await admin.get("/api/auth")).data.clientAccounts));
  });

  it("refuses requests from other sites and forged sessions", async () => {
    const evil = await admin.request("POST", "/api/auth/logout", {}, { origin: "https://evil.test" });
    assert.equal(evil.status, 403);
    const nullOrigin = await admin.request("POST", "/api/auth/logout", {}, { origin: "null" });
    assert.equal(nullOrigin.status, 403);
    const own = await admin.request("PATCH", "/api/admin/subscriptions", { id: "x" }, { origin: "http://site.test" });
    assert.equal(own.status, 404);

    const forged = guest();
    forged.cookie = "elmasry_session=eyJhbGciOiJub25lIn0.eyJzdWIiOiJ4IiwidiI6MH0.";
    assert.equal((await forged.get("/api/auth")).data.user, null);
  });

  it("sets a cookie that scripts cannot read", async () => {
    const res = await guest().post("/api/auth/login", ADMIN);
    const cookie = res.headers.get("set-cookie")!;
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.equal(res.data.token, undefined);
  });

  it("limits password guessing without locking out other visitors", async () => {
    const attacker = guest();
    const statuses: number[] = [];
    for (let i = 0; i < 10; i++) {
      statuses.push((await attacker.post("/api/auth/login", { email: ADMIN.email, password: `guess-${i}` })).status);
    }
    assert.deepEqual(statuses, [...Array(8).fill(401), 429, 429]);
    assert.equal((await guest().post("/api/auth/login", ADMIN)).status, 200);
  });

  it("does not leak internals in error answers", async () => {
    const res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{broken",
    });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: "The request could not be read", code: "BAD_REQUEST" });
    assert.equal((await guest().get("/api/missing")).status, 404);
  });
});

describe("passwords", () => {
  it("resets by email once, signs out old sessions and hides unknown addresses", async () => {
    const { browser } = await signUp("forgot@example.test");
    const unknown = await guest().post("/api/auth/forgot", { email: "nobody@example.test" });
    const known = await guest().post("/api/auth/forgot", { email: "forgot@example.test" });
    assert.deepEqual([unknown.status, unknown.text], [known.status, known.text]);

    let mail: ParsedMail | undefined;
    for (let i = 0; i < 20 && !mail; i++) {
      [mail] = await mailTo("forgot@example.test", /Reset your password/);
      if (!mail) await new Promise((r) => setTimeout(r, 50));
    }
    const token = /reset-password#token=([\w-]+)/.exec(mail!.text!)![1];
    const stored = await api.prisma.passwordResetToken.findFirstOrThrow();
    assert.notEqual(stored.tokenHash, token, "only a hash is stored");
    const sentRow = await api.prisma.emailOutbox.findFirstOrThrow({ where: { type: "PASSWORD_RESET" } });
    assert.equal(sentRow.html + sentRow.text, "", "the link is not kept after sending");

    const password = "Brand-new-pass-1";
    assert.equal((await guest().post("/api/auth/reset", { token, password: "short" })).status, 400);
    assert.equal((await guest().post("/api/auth/reset", { token, password })).status, 200);
    assert.equal((await guest().post("/api/auth/reset", { token, password })).data.code, "BAD_TOKEN");
    assert.equal((await browser.me()).user, null, "older sessions are signed out");
    assert.equal((await guest().post("/api/auth/login", { email: "forgot@example.test", password: PASSWORD })).status, 401);
    assert.equal((await guest().post("/api/auth/login", { email: "forgot@example.test", password })).status, 200);
    assert.equal((await mailTo("forgot@example.test", /password was changed/)).length, 1);
  });

  it("refuses an expired link", async () => {
    const { createHash } = await import("node:crypto");
    const user = await api.prisma.user.findUniqueOrThrow({ where: { email: "forgot@example.test" } });
    const token = "expired-token-expired-token";
    await api.prisma.passwordResetToken.create({
      data: { userId: user.id, expiresAt: new Date(Date.now() - 1000), tokenHash: createHash("sha256").update(token).digest("hex") },
    });
    assert.equal((await guest().post("/api/auth/reset", { token, password: "Whatever-pass-1" })).data.code, "BAD_TOKEN");
  });
});

describe("profile", () => {
  const profile = { name: "Renamed Client", email: "profile@example.test", phone: "+201111111111", goal: "Planche" };
  it("updates details, and asks for the password to change the email", async () => {
    const { browser, sub } = await signUp("profile@example.test");
    assert.equal((await browser.post("/api/auth/profile", { ...profile, role: "ADMIN" })).data.user.role, "CLIENT");
    const listed = (await admin.get("/api/admin/subscriptions")).data.subscriptions.find((s: Subscription) => s.id === sub.id);
    assert.equal(listed.clientName, "Renamed Client");

    const moved = { ...profile, email: "moved@example.test" };
    assert.equal((await browser.post("/api/auth/profile", moved)).data.code, "PASSWORD_REQUIRED");
    const taken = { ...profile, email: "new@example.test", currentPassword: PASSWORD };
    assert.equal((await browser.post("/api/auth/profile", taken)).data.code, "EMAIL_TAKEN");
    assert.equal((await browser.post("/api/auth/profile", { ...moved, currentPassword: PASSWORD })).status, 200);
    assert.equal((await mailTo("profile@example.test", /account email was changed/)).length, 1);
  });
});

describe("subscription lifecycle", () => {
  const DAY = 86_400_000;
  let client: Browser;
  let sub: Subscription;

  it("goes from request to payment to activation, with one email per step", async () => {
    ({ browser: client, sub } = await signUp("life@example.test"));
    const paid = await patchSub(sub.id, { status: "PAID" });
    assert.ok(paid.paidAt);
    assert.equal(paid.startDate, undefined);
    assert.equal((await client.me()).access.active, false);

    const active = await patchSub(sub.id, { status: "ACTIVE" });
    const days = (Date.parse(active.endDate!) - Date.parse(active.startDate!)) / DAY;
    assert.equal(days, sub.durationMonths * 30);
    await patchSub(sub.id, { status: "ACTIVE" });

    const me = await client.me();
    assert.equal(me.access.active, true);
    assert.ok(me.weeklyPlans.length > 0 && me.weeklyPlans.every((p) => p.targetLevel === "BEGINNER" && !p.userId));
    assert.equal((await mailTo("life@example.test", /payment is confirmed/)).length, 1);
    assert.equal((await mailTo("life@example.test", /subscription is active/)).length, 1);
  });

  it("puts a personal plan ahead of the templates and hides it from others", async () => {
    const template = (await client.me()).weeklyPlans[0];
    const body = {
      titleAr: "برنامج خاص", titleEn: "Personal plan", weekNumber: 2, targetLevel: "BEGINNER",
      subscriptionId: sub.id, libraryAccessGranted: false, days: template.days, active: true,
    };
    const saved = await admin.post("/api/admin/weekly-plans", body);
    assert.equal(saved.status, 200, saved.text);
    await admin.post("/api/admin/weekly-plans", { ...body, id: saved.data.weeklyPlan.id });

    const me = await client.me();
    assert.deepEqual(me.weeklyPlans.map((p) => p.titleEn), ["Personal plan"]);
    assert.equal(me.access.library, false, "the library switch is respected");
    assert.equal((await mailTo("life@example.test", /training plan is ready/)).length, 1, "one email however often it is saved");

    const other = await signUp("other@example.test");
    await patchSub(other.sub.id, { status: "ACTIVE" });
    assert.ok(!(await other.browser.get("/api/auth")).text.includes("Personal plan"));
  });

  it("renews on request only, at the server's price, without losing days", async () => {
    const plan = site.pricingPlans[1];
    const ask = { planId: plan.id, currencyCode: "EGP", paymentMethod: "INSTAPAY", userId: "someone-else", displayedAmount: 1 };
    const renewal: Subscription = (await client.post("/api/subscriptions/renew", ask)).data.subscription;
    assert.equal(renewal.status, "PENDING");
    assert.equal(renewal.kind, "RENEWAL");
    assert.equal(renewal.displayedAmount, plan.priceEgp);
    const again: Subscription = (await client.post("/api/subscriptions/renew", ask)).data.subscription;
    assert.equal(again.id, renewal.id, "asking twice keeps one request");
    assert.equal((await mailTo("life@example.test", /received your renewal request/)).length, 1);

    const before = (await client.me()).access;
    const active = await patchSub(renewal.id, { status: "ACTIVE" });
    assert.equal(active.startDate, before.endDate, "starts when the current period ends");
    assert.equal((await client.me()).access.daysRemaining, before.daysRemaining + plan.durationMonths * 30);
    assert.equal((await guest().post("/api/subscriptions/renew", ask)).status, 401);
  });

  it("extends, expires and reminds", async () => {
    const { browser, sub: s } = await signUp("ends@example.test");
    const refused = await admin.request("PATCH", "/api/admin/subscriptions", { id: s.id, extendDays: 7 });
    assert.equal(refused.status, 400, "nothing to extend yet");
    const active = await patchSub(s.id, { status: "ACTIVE" });
    const extended = await patchSub(s.id, { extendDays: 7 });
    assert.equal(Date.parse(extended.endDate!) - Date.parse(active.endDate!), 7 * DAY);

    const end = Date.parse(extended.endDate!);
    for (const daysLeft of [6.5, 6, 2.5, 0.5, 0.4]) await jobs.sendExpiryReminders(new Date(end - daysLeft * DAY));
    const reminders = await mailTo("ends@example.test", /subscription ends in/);
    assert.deepEqual(reminders.map((m) => m.subject), [
      "Your subscription ends in 7 days", "Your subscription ends in 3 days", "Your subscription ends in 1 day",
    ]);

    await api.prisma.subscription.update({ where: { id: s.id }, data: { endDate: new Date(Date.now() - 1000) } });
    const me = await browser.me();
    assert.equal(me.access.active, false, "access stops at the end date, even before the job runs");
    assert.deepEqual(me.weeklyPlans, []);
    await jobs.expireSubscriptions();
    await jobs.expireSubscriptions();
    assert.equal((await browser.me()).subscriptions[0].status, "EXPIRED");
    assert.equal((await mailTo("ends@example.test", /subscription has ended/)).length, 1);
  });

  it("exports a CSV that is safe to open", async () => {
    await signUp("formula@example.test", { clientName: "=HYPERLINK(1)" });
    const res = await admin.get("/api/admin/subscriptions/export");
    assert.match(res.headers.get("content-disposition")!, /subscriptions-\d{4}-\d\d-\d\d\.csv/);
    assert.match(res.text, /"'=HYPERLINK\(1\)"/);
  });
});

describe("email delivery", () => {
  const queue = (key: string) =>
    outbox.queueEmail(api.prisma, "PASSWORD_CHANGED", { name: "X" }, { to: `${key}@example.test`, locale: "en", dedupeKey: key });
  const row = (key: string) => api.prisma.emailOutbox.findUniqueOrThrow({ where: { dedupeKey: key } });

  it("retries a temporary failure and delivers once", async () => {
    await outbox.processOutbox();
    rejectWith = 451;
    await queue("temporary");
    await outbox.processOutbox();
    let email = await row("temporary");
    assert.deepEqual([email.status, email.attempts], ["PENDING", 1]);
    assert.ok(email.nextAttemptAt > new Date(), "waits before the next attempt");

    rejectWith = null;
    await api.prisma.emailOutbox.update({ where: { id: email.id }, data: { nextAttemptAt: new Date() } });
    await Promise.all([outbox.processOutbox(), outbox.processOutbox()]);
    email = await row("temporary");
    assert.deepEqual([email.status, email.html], ["SENT", ""]);
    assert.equal((await mailTo("temporary@example.test", /./)).length, 1);
  });

  it("gives up on a refused address and lets the admin retry", async () => {
    rejectWith = 550;
    await queue("refused");
    await outbox.processOutbox();
    const email = await row("refused");
    assert.equal(email.status, "FAILED");
    const list = (await admin.get("/api/admin/emails")).data;
    assert.equal(list.configured, true);
    assert.ok(list.emails.some((e: { id: string; lastError?: string }) => e.id === email.id && e.lastError));
    assert.ok(!JSON.stringify(list).includes("html"));

    rejectWith = null;
    assert.equal((await admin.post(`/api/admin/emails/${email.id}/retry`)).status, 200);
    assert.equal((await mailTo("refused@example.test", /./)).length, 1);
  });

  it("queues the same event only once and sends a test on demand", async () => {
    await queue("twice");
    await queue("twice");
    assert.equal((await mailTo("twice@example.test", /./)).length, 1);
    const res = await admin.post("/api/admin/emails/test");
    assert.deepEqual([res.status, res.data.to], [200, ADMIN.email]);
    rejectWith = 550;
    assert.equal((await admin.post("/api/admin/emails/test")).status, 502);
  });
});

describe("site content", () => {
  const put = (body: object) => admin.request("PUT", "/api/admin/site", body);

  it("saves every section and returns it unchanged", async () => {
    const full: SiteBundle = (await admin.get("/api/admin/site")).data;
    const { lastRateSync: _l, ...content } = full;
    content.siteConfig.hero.titleEn = 'New </script><script>alert(1)</script> title';
    content.pricingPlans[0].priceEgp = 2345.5;
    content.pricingPlans[1].active = false;
    const res = await put(content);
    assert.equal(res.status, 200, res.text);
    assert.deepEqual(res.data.exercises, full.exercises);
    const pub: SiteBundle = (await guest().get("/api/site")).data;
    assert.equal(pub.siteConfig.hero.titleEn, content.siteConfig.hero.titleEn);
    assert.equal(pub.pricingPlans.find((p) => p.id === content.pricingPlans[0].id)!.priceEgp, 2345.5);
    assert.ok(!pub.pricingPlans.some((p) => p.id === content.pricingPlans[1].id), "hidden plans are not public");
    assert.equal((await guest().post("/api/subscriptions", signupBody("hidden@example.test", { planId: content.pricingPlans[1].id }))).data.code, "PLAN_UNAVAILABLE");
  });

  it("escapes content embedded in the page", async () => {
    const { renderPage } = await import("../src/pages");
    const { getPublicBundle } = await import("../src/services/siteService");
    const bundle = await getPublicBundle();
    const home = renderPage("<head><!--head-->x<!--/head--></head><!--data-->", "/", bundle);
    assert.equal(home.html.match(/<\/script>/g)!.length, 1);
    assert.match(home.html, /rel="canonical" href="http:\/\/site\.test\/"/);
    const missing = renderPage("<!--head--><!--/head--><!--data-->", "/nope", bundle);
    assert.equal(missing.status, 404);
    assert.match(missing.html, /noindex/);
    assert.match((await guest().get("/robots.txt")).text, /Sitemap: http:\/\/site\.test\/sitemap\.xml/);
    assert.ok(!(await guest().get("/sitemap.xml")).text.includes("/client"));
  });

  it("refuses content that would break the site", async () => {
    const full: SiteBundle = (await admin.get("/api/admin/site")).data;
    const image = { ...full.siteConfig, hero: { ...full.siteConfig.hero, heroImageUrl: "javascript:alert(1)" } };
    for (const bad of [
      { siteConfig: image },
      { currencies: full.currencies.map((c) => ({ ...c, isDefault: false })) },
      { currencies: full.currencies.map((c) => (c.code === "EGP" ? { ...c, rateFromEgp: 2 } : c)) },
      { pricingPlans: [] },
      { quizConfig: { ...full.quizConfig, advancedThreshold: 1 } },
      { exercises: [full.exercises[0], { ...full.exercises[1], slug: full.exercises[0].slug }] },
      { users: [] },
    ]) {
      assert.equal((await put(bad)).status, 400, JSON.stringify(bad).slice(0, 80));
    }
  });

  it("keeps the stored rates and date when the rate service fails, and ignores absurd rates", async (t) => {
    const { syncExchangeRates } = await import("../src/services/siteService");
    const before: SiteBundle = (await admin.get("/api/admin/site")).data;
    const usd = before.currencies.find((c) => c.code === "USD")!;
    const answer = (body: unknown, status = 200) =>
      t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(body), { status }));

    let mock = answer({}, 500);
    assert.equal((await syncExchangeRates()).updated, false);
    mock.mock.restore();
    mock = answer({ result: "success", rates: { USD: 1000, SAR: before.currencies.find((c) => c.code === "SAR")!.rateFromEgp * 1.01 } });
    const result = await syncExchangeRates();
    mock.mock.restore();
    assert.equal(result.updated, true);
    assert.ok(result.lastRateSync);
    assert.equal(result.currencies.find((c) => c.code === "USD")!.rateFromEgp, usd.rateFromEgp);
    assert.notEqual(result.currencies.find((c) => c.code === "SAR")!.rateFromEgp, before.currencies.find((c) => c.code === "SAR")!.rateFromEgp);
  });
});

describe("uploads", () => {
  const png = Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(64)]);
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(64)]);
  const send = (b: Browser, kind: string, body: Buffer) =>
    b.request("POST", `/api/media/upload?kind=${kind}`, new Uint8Array(body), { "content-type": "application/octet-stream" });

  it("stores real images and videos and serves them", async () => {
    const image = await send(admin, "image", png);
    assert.equal(image.status, 201, image.text);
    const served = await fetch(base + image.data.url);
    assert.equal(served.headers.get("content-type"), "image/png");
    assert.equal(served.headers.get("x-content-type-options"), "nosniff");
    const video = await send(admin, "video", mp4);
    const part = await fetch(base + video.data.url, { headers: { range: "bytes=0-9" } });
    assert.equal(part.status, 206, "videos can be seeked");
  });

  it("refuses disguised files, oversized files and visitors", async () => {
    assert.equal((await send(guest(), "image", png)).status, 401);
    assert.equal((await send(admin, "image", Buffer.from("<html><script>alert(1)</script></html>"))).status, 415);
    assert.equal((await send(admin, "image", mp4)).status, 415);
    assert.equal((await send(admin, "image", Buffer.concat([png, Buffer.alloc(9 * 1024 * 1024)]))).status, 413);
    const { browser } = await signUp("upload@example.test");
    assert.equal((await send(browser, "video", mp4)).status, 403);
    assert.equal((await send(browser, "image", png)).status, 201);
    assert.deepEqual(fs.readdirSync(uploadDir).filter((f) => f.endsWith(".part")), [], "no partial files stay behind");
    assert.equal((await fetch(`${base}/uploads/..%2f..%2fpackage.json`)).status, 404);
  });
});

describe("health", () => {
  it("answers for monitoring", async () => {
    assert.deepEqual((await guest().get("/api/health")).data, { status: "ok" });
  });
});
