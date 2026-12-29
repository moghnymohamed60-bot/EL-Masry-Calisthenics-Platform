/** The whole business from the first visit to a published plan, in one run. */
import path from "node:path";
import { devices, expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { checkPage, setLang, test, visitorHeaders, watch } from "./helpers";
import { ADMIN_EMAIL, ADMIN_PASSWORD, BASE_URL, DATABASE_URL, TEMPORARY_PASSWORD } from "./settings";

test.describe.configure({ mode: "serial" });

const db = new PrismaClient({ datasources: { db: { url: DATABASE_URL } } });
const CLIENT = { email: "omar@example.test", password: "Client-password-1", name: "Omar Sample" };
const PHOTO = path.join(__dirname, "../frontend/public/images/coach/image1.jpeg");
const VIDEO = path.join(__dirname, "../frontend/public/videos/muscle-up/step-3.mp4");

let admin: Page;
let client: Page;
const problems: string[] = [];
const contexts: BrowserContext[] = [];

async function open(browser: Browser, options: object) {
  const context = await browser.newContext({ baseURL: BASE_URL, ...options });
  contexts.push(context);
  const headers = visitorHeaders();
  await context.route(`${BASE_URL}/**`, (route) => route.continue({ headers: { ...route.request().headers(), ...headers } }));
  await context.route(/youtube\.com|vimeo\.com/, (route) => route.fulfill({ contentType: "text/html", body: "<title>player</title>" }));
  const page = await context.newPage();
  watch(page, problems);
  await setLang(page, "en");
  return page;
}

test.beforeAll(async ({ browser }) => {
  admin = await open(browser, { viewport: { width: 1280, height: 900 } });
  client = await open(browser, devices["Pixel 7"]);
  for (const page of [admin, client]) page.on("dialog", (dialog) => void dialog.accept());
});
test.afterAll(async () => {
  for (const context of contexts) await context.close();
  await db.$disconnect();
});
test.afterEach(() => {
  // A refused sign-in is an expected answer.
  expect(problems.splice(0).filter((p) => !/status of 4\d\d/.test(p))).toEqual([]);
});

const saved = (page: Page, text: string | RegExp) => expect(page.getByRole("status").filter({ hasText: text })).toBeVisible();
const openTab = (name: string) => admin.getByRole("navigation", { name: "Dashboard sections" }).getByRole("button", { name }).click();
const clientTab = (name: string) => client.getByRole("navigation", { name: "Account sections" }).getByRole("button", { name }).click();
const emails = async (type: string, to: string) => db.emailOutbox.findMany({ where: { type, toEmail: to } });

test("the first admin must replace the temporary password", async () => {
  await admin.goto("/admin");
  await admin.getByLabel("Email").fill(ADMIN_EMAIL);
  await admin.getByLabel("Password").fill("wrong-password");
  await admin.getByRole("button", { name: "Sign in" }).click();
  await expect(admin.getByRole("alert")).toHaveText("Incorrect email or password.");
  await admin.getByLabel("Password").fill(TEMPORARY_PASSWORD);
  await admin.getByRole("button", { name: "Sign in" }).click();
  await expect(admin.getByRole("heading", { name: "Choose your own password" })).toBeVisible();
  await admin.getByLabel("Current password").fill(TEMPORARY_PASSWORD);
  await admin.getByLabel("New password").fill(ADMIN_PASSWORD);
  await admin.getByRole("button", { name: "Change password" }).click();
  await expect(admin.getByRole("heading", { name: "Awaiting payment or activation" })).toBeVisible();
});

test("a visitor takes the quiz and signs up on a phone", async () => {
  await client.goto("/pricing");
  await client.getByRole("button", { name: "Select Plan & Take Quiz" }).first().click();
  const dialog = client.getByRole("dialog");
  await dialog.getByLabel("Full name").fill(CLIENT.name);
  await dialog.getByLabel("WhatsApp number").fill("+20 100 000 0000");
  await dialog.getByLabel("Email").fill(CLIENT.email);
  await dialog.getByLabel("Account password").fill(CLIENT.password);
  await dialog.getByLabel("Age").fill("24");
  await dialog.getByLabel("Main training goal").fill("First muscle-up");
  await checkPage(client, "sign-up form");
  await dialog.getByRole("button", { name: /Start the level quiz/ }).click();
  while (await dialog.getByRole("progressbar").isVisible()) {
    const before = await dialog.getByText(/^Question \d+ of/).textContent();
    await dialog.locator("button[aria-pressed]").first().click();
    await expect(dialog.getByText(before!, { exact: true })).toHaveCount(0);
  }
  await expect(dialog.getByText("Your level")).toBeVisible();
  await checkPage(client, "quiz result");
  await dialog.getByRole("button", { name: /Confirm|Send|Subscribe|Complete/ }).click();
  await expect(dialog.getByText("Your request is saved and your account is ready")).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Send on WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
  await dialog.getByRole("link", { name: "Open my account" }).click();
  await expect(client.getByRole("heading", { name: CLIENT.name, exact: true })).toBeVisible();
  await expect(client.getByText("Your training schedule appears here")).toBeVisible();
  expect(await emails("SIGNUP_RECEIVED", CLIENT.email)).toHaveLength(1);
  expect(await emails("ADMIN_NEW_REQUEST", ADMIN_EMAIL)).toHaveLength(1);
});

test("the coach confirms, extends and annotates the subscription", async () => {
  await admin.reload();
  await expect(admin.getByText(CLIENT.name).first()).toBeVisible();
  await openTab("Subscriptions");
  await admin.getByLabel("Search name").fill("omar");
  const row = admin.getByRole("listitem").filter({ hasText: CLIENT.email });
  await row.getByLabel("Subscription status").selectOption("PAID");
  await saved(admin, "Status updated.");
  await row.getByLabel("Subscription status").selectOption("ACTIVE");
  await expect(row.getByRole("button", { name: "Add 30 days" })).toBeVisible();
  await row.getByRole("button", { name: "Add 30 days" }).click();
  await saved(admin, "30 days added.");
  await row.getByText("Details and notes").click();
  await row.getByLabel("Private notes").fill("Paid by InstaPay");
  await row.getByRole("button", { name: "Save notes" }).click();
  await saved(admin, "Notes saved.");
  await row.getByLabel("Client level").selectOption("INTERMEDIATE");
  await saved(admin, "Level updated.");
  expect(await emails("PAYMENT_CONFIRMED", CLIENT.email)).toHaveLength(1);
  expect(await emails("SUBSCRIPTION_ACTIVATED", CLIENT.email)).toHaveLength(1);
  const download = admin.waitForEvent("download");
  await admin.getByRole("link", { name: "Export for Excel" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.csv$/);
  await checkPage(admin, "subscriptions");
});

test("the coach publishes a personal plan", async () => {
  await admin.getByRole("button", { name: "Weekly plan" }).last().click();
  await admin.getByRole("button", { name: "New plan" }).click();
  await admin.getByRole("button", { name: "Save and publish" }).click();
  await expect(admin.getByRole("alert")).toHaveText("Add at least one exercise to day 1.");
  await admin.getByRole("button", { name: "5-day template" }).click();
  await expect(admin.getByRole("heading", { name: "Day 5" })).toBeVisible();
  await admin.getByLabel("Add an exercise from the library").first().selectOption({ index: 1 });
  await admin.getByLabel("Sets").first().fill("6");
  await checkPage(admin, "plan form");
  await admin.getByRole("button", { name: "Save and publish" }).click();
  await saved(admin, "Plan saved and published");
  expect(await emails("PLAN_PUBLISHED", CLIENT.email)).toHaveLength(1);
});

test("the client sees the plan, the library and the coach tab", async () => {
  await client.reload();
  await expect(client.getByText(/days left/)).toBeVisible();
  await expect(client.getByText("Omar Sample's program")).toBeVisible();
  await expect(client.getByText(/6 sets/i).first()).toBeVisible();
  expect(await client.content()).not.toContain("Paid by InstaPay");
  await checkPage(client, "client schedule");
  await clientTab("Library");
  await expect(client.getByPlaceholder("Search exercise or skill...")).toBeVisible();
  await checkPage(client, "client library");
  await clientTab("Coach");
  await client.getByLabel("Your notes").fill("Feeling strong");
  await expect(client.getByRole("link", { name: "Send the report on WhatsApp" })).toHaveAttribute("href", /Feeling%20strong/);
  await checkPage(client, "client coach");
});

test("the client edits the profile and the password", async () => {
  await clientTab("Profile");
  await client.getByLabel("Choose a profile photo").setInputFiles(PHOTO);
  await expect(client.getByRole("button", { name: "Remove photo" })).toBeVisible();
  await client.getByLabel("Weight (kg)").fill("77.5");
  await client.getByRole("button", { name: "Save my details" }).click();
  await saved(client, "Your details are saved.");
  await checkPage(client, "client profile");
  const row = await db.user.findUniqueOrThrow({ where: { email: CLIENT.email } });
  expect(Number(row.weightKg)).toBe(77.5);
  expect(row.photoUrl).toMatch(/^\/uploads\//);

  await client.getByLabel("Current password").fill(CLIENT.password);
  CLIENT.password = "Client-password-2";
  await client.getByLabel("New password").fill(CLIENT.password);
  await client.getByRole("button", { name: "Change password" }).click();
  await saved(client, "Your password is changed.");
});

test("the client asks for a renewal", async () => {
  await clientTab("Plan");
  await client.getByRole("button", { name: "InstaPay" }).click();
  await client.getByRole("button", { name: "Send subscription request" }).click();
  await expect(client.getByText("is awaiting payment")).toBeVisible();
  await expect(client.getByRole("link", { name: "Continue on WhatsApp" })).toBeVisible();
  await checkPage(client, "client subscription");
  expect(await emails("RENEWAL_RECEIVED", CLIENT.email)).toHaveLength(1);
});

test("the client signs out and recovers a forgotten password", async () => {
  await client.getByRole("button", { name: "Sign out" }).click();
  await client.getByRole("link", { name: "Forgot your password?" }).click();
  await client.getByLabel("Your account email").fill(CLIENT.email);
  await client.getByRole("button", { name: "Send the link" }).click();
  await expect.poll(async () => (await emails("PASSWORD_RESET", CLIENT.email)).length).toBe(1);
  const [mail] = await emails("PASSWORD_RESET", CLIENT.email);
  const link = /http\S+\/reset-password#token=[\w.-]+/.exec(mail.text)![0];
  await client.goto(link);
  CLIENT.password = "Client-password-3";
  await client.getByLabel("New password").fill(CLIENT.password);
  await client.getByRole("button", { name: "Save password" }).click();
  await client.getByRole("link", { name: "Sign in" }).click();
  await client.getByLabel("Email").fill(CLIENT.email);
  await client.getByLabel("Password").fill(CLIENT.password);
  await client.getByRole("button", { name: "Sign in" }).click();
  await expect(client.getByRole("heading", { name: CLIENT.name, exact: true })).toBeVisible();
  await client.goto("/admin");
  await expect(client.getByText("This page is only for the site's administrators.")).toBeVisible();
});

test("the coach adds, edits and deletes an exercise with an uploaded video", async () => {
  await openTab("Exercises");
  await admin.getByRole("button", { name: "Add exercise" }).click();
  await admin.getByLabel("Exercise name (Arabic)").fill("تمرين تجريبي");
  await admin.getByLabel("Exercise name (English)").fill("Sample Drill");
  await admin.getByLabel("Description (Arabic)").fill("شرح");
  await admin.getByLabel("Description (English)").fill("Explanation");
  await admin.getByLabel("Form cues (English)").fill("One\nTwo");
  const upload = admin.getByLabel("Video (YouTube link or MP4 file): upload a file");
  await upload.setInputFiles(VIDEO);
  await expect(admin.getByRole("textbox", { name: "Video (YouTube link or MP4 file)" })).toHaveValue(/^\/uploads\/.+\.mp4$/);
  await admin.getByRole("button", { name: "Add a video to the series" }).click();
  await admin.getByRole("textbox", { name: "Video (YouTube link or MP4 file)" }).last().fill("https://youtu.be/2z8JmcrW-As");
  await admin.getByLabel("Step title (Arabic)").last().fill("الخطوة ٢");
  await admin.getByLabel("Step title (English)").last().fill("Second step");
  await checkPage(admin, "exercise form");
  await admin.getByRole("button", { name: "Save exercise" }).click();
  await saved(admin, "Exercise saved.");

  await client.goto("/exercises");
  await client.getByPlaceholder("Search exercise or skill...").fill("Sample Drill");
  await client.getByRole("button", { name: /Sample Drill/ }).first().click();
  await expect(client.getByRole("dialog").getByText("Second step")).toBeVisible();
  await expect(client.getByRole("dialog").getByText("Two")).toBeVisible();

  await admin.getByRole("button", { name: "Edit: Sample Drill" }).click();
  await expect(admin.getByLabel("Form cues (English)")).toHaveValue("One\nTwo");
  await admin.getByRole("button", { name: "Delete video 2" }).click();
  await admin.getByRole("button", { name: "Save exercise" }).click();
  await saved(admin, "Exercise saved.");
  await admin.getByRole("button", { name: "Delete: Sample Drill" }).click();
  await saved(admin, "Exercise deleted.");
  await client.goto("/exercises");
  await client.getByPlaceholder("Search exercise or skill...").fill("Sample Drill");
  await expect(client.getByRole("button", { name: /Sample Drill/ })).toHaveCount(0);
});

test("the coach changes prices, content and the quiz", async () => {
  await openTab("Pricing");
  await admin.getByLabel("Price in EGP").first().fill("777");
  await checkPage(admin, "pricing form");
  await admin.getByRole("button", { name: "Save plans" }).click();
  await saved(admin, "Plans saved.");
  await admin.getByLabel("Rounding USD").selectOption("5");
  await admin.getByRole("button", { name: "Save currencies" }).click();
  await saved(admin, "Currencies saved.");

  await openTab("Site content");
  await admin.getByLabel("Main title (English)").fill("TRAIN WITH A CHAMPION");
  await checkPage(admin, "content form");
  await admin.getByRole("button", { name: "Save", exact: true }).first().click();
  await saved(admin, "Saved and live on the site.");
  await admin.getByRole("button", { name: "Reviews" }).click();
  await admin.getByRole("button", { name: "Add" }).click();
  for (const [name, value] of [["Client name", "Sara"], ["Level description", "Advanced"], ["Review", "Great coaching"]]) {
    await admin.getByLabel(`${name} (Arabic)`).fill(value);
    await admin.getByLabel(`${name} (English)`).fill(value);
  }
  await admin.getByRole("button", { name: "Save", exact: true }).click();
  await saved(admin, "Saved and live on the site.");
  for (const section of ["Transformations", "Championships", "Numbers and journey", "Steps and FAQ"]) {
    await admin.getByRole("button", { name: section, exact: true }).click();
    await admin.getByRole("button", { name: /^Edit: / }).first().click();
    await checkPage(admin, section);
    await admin.getByRole("button", { name: "Save", exact: true }).click();
    await saved(admin, "Saved and live on the site.");
  }

  await openTab("Level quiz");
  await admin.getByLabel("Points").first().fill("2");
  await checkPage(admin, "quiz form");
  await admin.getByRole("button", { name: "Save quiz" }).click();
  await saved(admin, "Quiz saved.");

  await client.goto("/");
  await expect(client.getByRole("heading", { level: 1 })).toContainText("TRAIN WITH A CHAMPION");
  await expect(client.getByText("Great coaching")).toBeVisible();
  await client.goto("/pricing");
  await expect(client.getByText("777").first()).toBeVisible();
});

test("overview, emails, account and the read-only client view", async () => {
  await openTab("Overview");
  await expect(admin.getByText("Active clients now")).toBeVisible();
  await checkPage(admin, "overview");
  await openTab("Emails");
  await expect(admin.getByText("Email is not set up yet")).toBeVisible();
  await expect(admin.getByText("New weekly plan")).toBeVisible();
  await checkPage(admin, "emails");
  await openTab("My account");
  await admin.getByLabel("WhatsApp number").fill("+201000000001");
  await admin.getByRole("button", { name: "Save my details" }).click();
  await saved(admin, "Your details are saved.");
  await checkPage(admin, "account");

  await openTab("Subscriptions");
  await admin.getByRole("link", { name: "View account" }).first().click();
  await expect(admin.getByRole("heading", { name: CLIENT.name, exact: true })).toBeVisible();
  await expect(admin.getByText("Omar Sample's program")).toBeVisible();
  await admin.getByRole("button", { name: "Plan", exact: true }).click();
  await expect(admin.getByRole("button", { name: "Send subscription request" })).toHaveCount(0);
});

test("deleting a subscription ends the client's access", async () => {
  await admin.goto("/admin?tab=subscriptions");
  const buttons = admin.getByRole("button", { name: "Delete" });
  // The first subscription and the renewal.
  for (const left of [1, 0]) {
    await buttons.first().click();
    await expect(buttons).toHaveCount(left);
  }
  await client.goto("/client");
  await expect(client.getByText("You have no active subscription right now.")).toBeVisible();
  await admin.getByRole("button", { name: "Sign out" }).click();
  await expect(admin.getByRole("heading", { name: "Dashboard sign-in" })).toBeVisible();
});
