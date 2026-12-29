import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import type { z } from "zod";
import type { ClientAccountBundle, Locale, User, WeeklyPlan } from "../../../shared/types";
import type { UpdateProfileSchema } from "../../../shared/schemas";
import { env } from "../config/env";
import { kickOutbox, queueEmail } from "../email/outbox";
import { isUniqueViolation, prisma, withTransaction } from "../storage/prisma";
import { deleteUpload } from "../storage/uploads";
import { toSubscription, toUser, toWeeklyPlan, weeklyPlanInclude } from "../storage/mappers";
import { getClientAccess } from "../utils/dates";
import { HttpError } from "../utils/errors";
import { signSession } from "../utils/session";

/** Lower only in tests, where the cost of hashing would be most of the run time. */
const BCRYPT_ROUNDS = env.NODE_ENV === "test" ? 4 : 12;
const RESET_MINUTES = 60;
/** Compared against when the email is unknown, so both cases take the same time. */
const DUMMY_HASH = bcrypt.hashSync(randomBytes(16).toString("hex"), BCRYPT_ROUNDS);

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export interface SessionResult {
  token: string;
  user: User;
}

export async function login(email: string, password: string): Promise<SessionResult> {
  const user = await prisma.user.findUnique({ where: { email } });
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !matches) throw new HttpError(401, "Incorrect email or password", "BAD_CREDENTIALS");
  return { token: await signSession(user), user: toUser(user) };
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<SessionResult> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, "Your current password is incorrect", "WRONG_PASSWORD");
  }
  if (currentPassword === newPassword) {
    throw new HttpError(400, "Choose a password you have not used here", "SAME_PASSWORD");
  }
  const passwordHash = await hashPassword(newPassword);
  const updated = await setPassword(user.id, passwordHash);
  return { token: await signSession(updated), user: toUser(updated) };
}

async function setPassword(userId: string, passwordHash: string) {
  const updated = await withTransaction(async (tx) => {
    const row = await tx.user.update({
      where: { id: userId },
      data: { passwordHash, forcePasswordChange: false, tokenVersion: { increment: 1 } },
    });
    await tx.passwordResetToken.deleteMany({ where: { userId } });
    await queueEmail(tx, "PASSWORD_CHANGED", { name: row.name }, {
      to: row.email,
      locale: row.locale as Locale,
    });
    return row;
  });
  kickOutbox();
  return updated;
}

/** Always succeeds from the caller's point of view, so it does not reveal who has an account. */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  const token = randomBytes(32).toString("base64url");
  await withTransaction(async (tx) => {
    await tx.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await tx.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000),
      },
    });
    await queueEmail(
      tx,
      "PASSWORD_RESET",
      { name: user.name, minutes: RESET_MINUTES, url: `${env.APP_URL}/reset-password#token=${token}` },
      { to: user.email, locale: user.locale as Locale }
    );
  });
  kickOutbox();
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const passwordHash = await hashPassword(password);
  const invalid = new HttpError(400, "This link has expired or was already used", "BAD_TOKEN");
  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row) throw invalid;
  // The condition makes the token single-use even if two requests arrive together.
  const used = await prisma.passwordResetToken.updateMany({
    where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  if (used.count === 0) throw invalid;
  await setPassword(row.userId, passwordHash);
}

async function buildBundle(userRow: Parameters<typeof toUser>[0]): Promise<ClientAccountBundle> {
  const [subRows, planRows] = await Promise.all([
    prisma.subscription.findMany({ where: { userId: userRow.id }, orderBy: { createdAt: "desc" } }),
    prisma.weeklyPlan.findMany({
      where: {
        active: true,
        OR: [
          { userId: userRow.id },
          { userId: null, subscriptionId: null, targetLevel: userRow.level },
        ],
      },
      include: weeklyPlanInclude,
      orderBy: [{ weekNumber: "desc" }, { updatedAt: "desc" }],
    }),
  ]);
  const subscriptions = subRows.map(toSubscription);
  const plans = planRows.map(toWeeklyPlan);
  const personal = plans.filter((p) => p.userId);
  // The general templates are only a starting point until the coach publishes a personal plan.
  const visible: WeeklyPlan[] = personal.length ? personal : plans;
  const libraryGranted = visible.length === 0 || visible.some((p) => p.libraryAccessGranted !== false);
  const access = getClientAccess(subscriptions, libraryGranted);
  return {
    user: toUser(userRow),
    // Coach notes are internal.
    subscriptions: subscriptions.map(({ notes: _notes, ...rest }) => rest),
    weeklyPlans: access.active ? visible : [],
    access,
  };
}

/** The signed-in person's own data. Only an admin also gets the list of client accounts. */
export async function getSession(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.forcePasswordChange) {
    const access = getClientAccess([], false);
    return { user: toUser(user), subscriptions: [], weeklyPlans: [], access };
  }
  const bundle = await buildBundle(user);
  if (user.role !== "ADMIN") return bundle;
  const clients = await prisma.user.findMany({
    where: { role: "CLIENT" },
    select: { id: true, name: true, level: true },
    orderBy: { createdAt: "desc" },
  });
  return { ...bundle, clientAccounts: clients };
}

/** Lets an admin look at one client's portal. */
export async function getClientBundle(clientId: string): Promise<ClientAccountBundle> {
  const user = await prisma.user.findFirst({ where: { id: clientId, role: "CLIENT" } });
  if (!user) throw new HttpError(404, "Client not found");
  return buildBundle(user);
}

export async function updateProfile(
  userId: string,
  input: z.infer<typeof UpdateProfileSchema>
): Promise<User> {
  const before = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const { currentPassword, ...profile } = input;
  const emailChanged = profile.email !== before.email;
  if (emailChanged) {
    const ok = currentPassword && (await bcrypt.compare(currentPassword, before.passwordHash));
    if (!ok) {
      throw new HttpError(400, "Enter your current password to change your email", "PASSWORD_REQUIRED");
    }
  }

  // A field left empty clears the stored value.
  const data = {
    ...profile,
    age: profile.age ?? null,
    heightCm: profile.heightCm ?? null,
    weightKg: profile.weightKg ?? null,
    goal: profile.goal || null,
    injuries: profile.injuries || null,
    photoUrl: profile.photoUrl ?? null,
  };
  try {
    const updated = await withTransaction(async (tx) => {
      const row = await tx.user.update({ where: { id: userId }, data });
      await tx.subscription.updateMany({
        where: { userId, status: { not: "EXPIRED" } },
        data: {
          clientName: row.name,
          clientPhone: row.phone ?? "",
          clientEmail: row.email,
          age: row.age,
          heightCm: row.heightCm,
          weightKg: row.weightKg,
          goal: row.goal,
          injuries: row.injuries,
        },
      });
      if (emailChanged) {
        await queueEmail(tx, "EMAIL_CHANGED", { name: row.name, newEmail: row.email }, {
          to: before.email,
          locale: row.locale as Locale,
        });
      }
      return row;
    });
    if (before.photoUrl && before.photoUrl !== updated.photoUrl) await deleteUpload(before.photoUrl);
    if (emailChanged) kickOutbox();
    return toUser(updated);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new HttpError(409, "This email address is already in use", "EMAIL_TAKEN");
    }
    throw error;
  }
}
