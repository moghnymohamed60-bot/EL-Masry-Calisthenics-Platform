import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, it } from "node:test";
import {
  PasswordSchema,
  SignupSubscriptionSchema,
  SiteUpdateSchema,
  TransformationSchema,
} from "../../shared/schemas";
import { getDownloadUrl, isSafeUrl, normalizeVideoUrl } from "../../shared/media";
import { scoreQuizAnswers } from "../../shared/quiz";
import type { Subscription } from "../../shared/types";
import * as seed from "../src/data/seedData";
import { renderEmail, type EmailData, type EmailType } from "../src/email/templates";
import { csvCell } from "../src/utils/csv";
import { DAY_MS, getClientAccess } from "../src/utils/dates";

describe("URLs", () => {
  it("accepts site paths and https only", () => {
    assert.ok(isSafeUrl("/images/a.jpeg"));
    assert.ok(isSafeUrl("https://example.com/a.jpg"));
    for (const bad of ["javascript:alert(1)", "data:image/png;base64,AA", "blob:x", "//evil.test/a", "http://a.test", 'https://a.test/"onload', ""]) {
      assert.equal(isSafeUrl(bad), false, bad);
    }
  });

  it("turns every common YouTube and Vimeo link into an embed link", () => {
    const embed = "https://www.youtube.com/embed/OmS5XnB-K2g";
    for (const link of [
      "https://www.youtube.com/watch?v=OmS5XnB-K2g&t=10s",
      "https://youtu.be/OmS5XnB-K2g?si=abc",
      "https://www.youtube.com/shorts/OmS5XnB-K2g",
      "https://m.youtube.com/live/OmS5XnB-K2g",
      embed,
    ]) {
      assert.equal(normalizeVideoUrl(link), embed);
    }
    assert.equal(normalizeVideoUrl("https://vimeo.com/123456"), "https://player.vimeo.com/video/123456");
    assert.equal(normalizeVideoUrl("/videos/a.mp4"), "/videos/a.mp4");
    assert.equal(normalizeVideoUrl("https://www.youtube.com/@channel"), null);
    assert.equal(normalizeVideoUrl("https://example.com/page"), null);
  });

  it("offers downloads only for our own files", () => {
    assert.equal(getDownloadUrl({ videoUrl: "/videos/a.mp4" }), "/videos/a.mp4");
    assert.equal(getDownloadUrl({ videoUrl: "https://www.youtube.com/embed/OmS5XnB-K2g" }), null);
  });
});

describe("input rules", () => {
  const signup = {
    clientName: "Test Client",
    clientPhone: "+20 100 000 0000",
    clientEmail: " Test@Example.com ",
    password: "long-enough",
    age: "",
    heightCm: "175",
    quizAnswers: { q1: 0 },
    planId: "plan-1",
  };
  it("cleans up a signup and drops client-side scores and prices", () => {
    const parsed = SignupSubscriptionSchema.parse({ ...signup, displayedAmount: 1, quizScore: 99, role: "ADMIN" });
    assert.equal(parsed.clientEmail, "test@example.com");
    assert.equal(parsed.heightCm, 175);
    assert.equal(parsed.age, undefined);
    for (const key of ["displayedAmount", "quizScore", "role"]) assert.ok(!(key in parsed), key);
  });
  it("refuses bad contact details, weak passwords and unconnected payment gateways", () => {
    for (const bad of [
      { clientEmail: "nope" },
      { clientPhone: "12" },
      { password: "short" },
      { paymentMethod: "PAYMOB" },
      { age: 5 },
    ]) {
      assert.equal(SignupSubscriptionSchema.safeParse({ ...signup, ...bad }).success, false, JSON.stringify(bad));
    }
  });
  it("measures passwords in bytes, as bcrypt does", () => {
    assert.ok(PasswordSchema.safeParse("a".repeat(72)).success);
    assert.equal(PasswordSchema.safeParse("ك".repeat(40)).success, false);
  });
  it("accepts all default content, so the admin can always save it", () => {
    const result = SiteUpdateSchema.required().safeParse({
      siteConfig: seed.INITIAL_SITE_CONFIG,
      pricingPlans: seed.INITIAL_PRICING_PLANS,
      currencies: seed.INITIAL_CURRENCIES,
      exercises: seed.INITIAL_EXERCISES,
      quizConfig: seed.INITIAL_QUIZ_CONFIG,
      transformations: seed.INITIAL_TRANSFORMATIONS,
    });
    assert.ok(result.success, JSON.stringify(result.error?.issues));
  });
  it("refuses scripts and inline image data in content", () => {
    for (const beforePhoto of ["javascript:alert(1)", "data:image/png;base64,AAAA"]) {
      assert.equal(TransformationSchema.safeParse({ ...seed.INITIAL_TRANSFORMATIONS[0], beforePhoto }).success, false);
    }
  });
});

describe("quiz scoring", () => {
  const { questions } = seed.INITIAL_QUIZ_CONFIG;
  it("scores by option index and refuses incomplete or invented answers", () => {
    const first = Object.fromEntries(questions.map((q) => [q.id, 0]));
    assert.equal(scoreQuizAnswers(questions, first), questions.reduce((sum, q) => sum + q.options[0].points, 0));
    assert.equal(scoreQuizAnswers(questions, { ...first, [questions[0].id]: 99 }), null);
    assert.equal(scoreQuizAnswers(questions, { [questions[0].id]: 0 }), null);
  });
});

describe("CSV", () => {
  it("quotes cells and disarms formulas", () => {
    assert.equal(csvCell('say "hi"'), '"say ""hi"""');
    for (const start of ["=", "+", "-", "@", "\t"]) assert.equal(csvCell(`${start}1`)[1], "'");
    assert.equal(csvCell(-5), "-5");
    assert.equal(csvCell(undefined), '""');
  });
});

describe("client access", () => {
  const now = new Date("2026-06-01T00:00:00Z");
  const at = (days: number) => new Date(now.getTime() + days * DAY_MS).toISOString();
  const sub = (status: string, start?: number, end?: number) =>
    ({
      status,
      startDate: start === undefined ? undefined : at(start),
      endDate: end === undefined ? undefined : at(end),
    }) as Subscription;

  it("is closed without a running subscription", () => {
    for (const subs of [[], [sub("PENDING")], [sub("PAID")], [sub("ACTIVE", -30, 0)], [sub("ACTIVE", 5, 35)], [sub("EXPIRED", -5, 5)]]) {
      assert.equal(getClientAccess(subs, true, now).active, false);
    }
  });
  it("adds up back-to-back periods", () => {
    const access = getClientAccess([sub("ACTIVE", -20, 10), sub("ACTIVE", 10, 40)], false, now);
    assert.deepEqual(
      [access.active, access.library, access.daysRemaining, access.totalDays],
      [true, false, 40, 60]
    );
  });
});

describe("email templates", () => {
  const evil = '<img src=x onerror="alert(1)">';
  const person = { name: evil, plan: "Plan", amount: "$45" };
  const samples: EmailData = {
    SIGNUP_RECEIVED: person,
    RENEWAL_RECEIVED: person,
    ADMIN_NEW_REQUEST: { renewal: false, ...person, phone: "1", email: "a@b.c", level: "BEGINNER", payment: "WHATSAPP", goal: evil, injuries: "" },
    PAYMENT_CONFIRMED: person,
    SUBSCRIPTION_ACTIVATED: { name: evil, plan: "Plan", start: new Date(0), end: new Date(DAY_MS) },
    PLAN_PUBLISHED: { name: evil, title: evil, week: 2 },
    EXPIRY_REMINDER: { name: evil, days: 3, end: new Date(0) },
    SUBSCRIPTION_EXPIRED: { name: evil, end: new Date(0) },
    PASSWORD_RESET: { name: evil, url: "https://site.test/reset-password#token=abc", minutes: 60 },
    PASSWORD_CHANGED: { name: evil },
    EMAIL_CHANGED: { name: evil, newEmail: "new@b.c" },
    TEST: {},
  };
  const ctx = { appUrl: "https://site.test", whatsappUrl: "https://wa.me/20100" };

  for (const type of Object.keys(samples) as EmailType[]) {
    it(`${type} renders safely in both languages`, () => {
      for (const locale of ["ar", "en"] as const) {
        const mail = renderEmail(type, locale, samples[type], ctx);
        assert.ok(mail.subject && mail.text);
        assert.ok(!mail.html.includes("<img"), "values must be escaped");
        assert.ok(!/undefined|null|\[object|NaN|Invalid Date/.test(mail.html + mail.text));
        assert.ok(mail.html.includes(`dir="${locale === "ar" ? "rtl" : "ltr"}"`));
        assert.equal(/[\u0600-\u06FF]/.test(mail.text), locale === "ar");
      }
    });
  }
  it("keeps line breaks out of subjects", () => {
    const data = { ...samples.ADMIN_NEW_REQUEST, name: "A\r\nBcc: victim@b.c" };
    assert.ok(!/[\r\n]/.test(renderEmail("ADMIN_NEW_REQUEST", "en", data, ctx).subject));
  });
});

describe("production settings", () => {
  const good = {
    PATH: process.env.PATH,
    NODE_ENV: "production",
    DATABASE_URL: "mysql://u:p@db/x",
    JWT_SECRET: "k".repeat(48),
    APP_URL: "https://site.test",
    SEED_DEMO_DATA: "false",
    SMTP_HOST: "",
    SMTP_USER: "",
    SMTP_PASS: "",
  };
  const load = (change: Record<string, string>) =>
    spawnSync(process.execPath, ["--import", "tsx", "-e", "import('./src/config/env.ts')"], {
      cwd: path.join(__dirname, ".."),
      env: { ...good, ...change },
      encoding: "utf-8",
    });

  it("starts with good settings", () => assert.equal(load({}).status, 0));
  for (const [name, change] of Object.entries({
    JWT_SECRET: { JWT_SECRET: "short" },
    DATABASE_URL: { DATABASE_URL: "" },
    APP_URL: { APP_URL: "http://site.test" },
    SEED_DEMO_DATA: { SEED_DEMO_DATA: "true" },
    MAIL_FROM: { SMTP_HOST: "smtp.site.test", MAIL_FROM: "" },
  })) {
    it(`refuses to start with a bad ${name}`, () => {
      const { status, stderr } = load(change as Record<string, string>);
      assert.equal(status, 1);
      assert.match(stderr, new RegExp(name));
    });
  }
});
