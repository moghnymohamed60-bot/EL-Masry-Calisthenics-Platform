import { z } from "zod";
import { isSafeUrl, normalizeVideoUrl } from "../media";

const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;

const text = (max = 300) => z.string().trim().max(max);
const requiredText = (max = 300) => text(max).min(1);

const imageUrl = text(1000).refine(isSafeUrl, "Use an uploaded photo or an https:// image link");
const linkUrl = text(1000).refine((v) => v === "" || isSafeUrl(v), "Use a full https:// link");
const videoUrl = text(1000).transform((value, ctx) => {
  const normalized = normalizeVideoUrl(value);
  if (!normalized) {
    ctx.addIssue({ code: "custom", message: "Use a YouTube or Vimeo link, or upload a video file" });
    return z.NEVER;
  }
  return normalized;
});
/** Empty means "none". */
const optionalUrl = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), schema.optional());
const optionalNumber = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().min(min).max(max).optional()
  );

export const EmailSchema = z.string().trim().toLowerCase().max(191).pipe(z.email("Enter a valid email address"));
/** bcrypt reads 72 bytes at most, so anything longer is refused rather than cut. */
export const PasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Password is too long");
const PhoneSchema = z
  .string()
  .trim()
  .max(25)
  .regex(/^\+?[\d\s()-]+$/, "Enter a valid phone number")
  .refine((v) => {
    const digits = v.replace(/\D/g, "").length;
    return digits >= 8 && digits <= 15;
  }, "Enter a valid phone number");

const profileFields = {
  age: optionalNumber(12, 99).pipe(z.number().int().optional()),
  heightCm: optionalNumber(100, 230),
  weightKg: optionalNumber(30, 250),
  goal: text(1000).optional(),
  injuries: text(2000).optional(),
};

/** Payment routes a client can choose. Both are settled with the coach in person. */
export const OFFERED_PAYMENT_METHODS = ["WHATSAPP", "INSTAPAY"] as const;

export const SignupSubscriptionSchema = z.object({
  clientName: text(100).min(2, "Name is required"),
  clientPhone: PhoneSchema,
  clientEmail: EmailSchema,
  password: PasswordSchema,
  ...profileFields,
  /** Question id to the index of the chosen option. The server does the scoring. */
  quizAnswers: z.record(z.string().max(64), z.number().int().min(0).max(20)),
  planId: requiredText(64),
  currencyCode: z.string().length(3).default("EGP"),
  paymentMethod: z.enum(OFFERED_PAYMENT_METHODS).default("WHATSAPP"),
  locale: z.enum(["ar", "en"]).default("ar"),
});

export const RenewSubscriptionSchema = SignupSubscriptionSchema.pick({
  planId: true,
  currencyCode: true,
  paymentMethod: true,
});

export const UpdateSubscriptionSchema = z
  .object({
    id: requiredText(64),
    status: z.enum(["PENDING", "PAID", "ACTIVE", "EXPIRED"]).optional(),
    notes: text(2000).optional(),
    assessedLevel: z.enum(LEVELS).optional(),
    extendDays: z.number().int().min(1).max(366).optional(),
  })
  .strict();

export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1).max(191),
  password: z.string().min(1).max(200),
});
export const ForgotPasswordSchema = z.object({ email: EmailSchema });
export const ResetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: PasswordSchema,
});
export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: PasswordSchema,
});
export const UpdateProfileSchema = z.object({
  name: text(100).min(2, "Name is required"),
  email: EmailSchema,
  phone: PhoneSchema,
  ...profileFields,
  photoUrl: optionalUrl(imageUrl),
  locale: z.enum(["ar", "en"]).optional(),
  /** Needed only when the email address changes. */
  currentPassword: z.string().max(200).optional(),
});

export const ExerciseVideoItemSchema = z.object({
  id: requiredText(100),
  stepNumber: z.number().int().positive(),
  titleAr: requiredText(),
  titleEn: requiredText(),
  level: z.enum(LEVELS),
  videoUrl,
  downloadUrl: optionalUrl(imageUrl),
  duration: text(20).optional(),
  notesAr: text(2000).optional(),
  notesEn: text(2000).optional(),
});

export const ExerciseSchema = z.object({
  id: requiredText(100),
  slug: requiredText(150).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use letters, numbers and dashes"),
  titleAr: requiredText(180),
  titleEn: requiredText(180),
  descriptionAr: requiredText(5000),
  descriptionEn: requiredText(5000),
  level: z.enum(LEVELS),
  muscleGroup: requiredText(50),
  skill: requiredText(50),
  videoUrl,
  downloadUrl: optionalUrl(imageUrl),
  videoSeries: z.array(ExerciseVideoItemSchema).max(50).optional(),
  thumbnailUrl: imageUrl,
  photos: z.array(imageUrl).max(30).default([]),
  cuesAr: z.array(requiredText(500)).max(30).default([]),
  cuesEn: z.array(requiredText(500)).max(30).default([]),
  featured: z.boolean().default(true),
});

export const CurrencyConfigSchema = z.object({
  code: z.string().regex(/^[A-Z]{3}$/),
  nameEn: requiredText(100),
  nameAr: requiredText(100),
  symbol: requiredText(20),
  flag: text(20),
  decimals: z.number().int().min(0).max(3),
  rateFromEgp: z.number().positive().max(1_000_000_000),
  isAutoRate: z.boolean(),
  roundingRule: z.union([z.literal(1), z.literal(5), z.literal(10), z.literal(50)]),
  enabled: z.boolean(),
  isDefault: z.boolean(),
  sortOrder: z.number().int(),
});

export const PricingPlanSchema = z.object({
  id: requiredText(64),
  slug: requiredText(100),
  durationMonths: z.number().int().min(1).max(60),
  labelAr: requiredText(100),
  labelEn: requiredText(100),
  priceEgp: z.number().positive().max(10_000_000),
  isBestValue: z.boolean(),
  savingPercent: z.number().int().min(0).max(100),
  sortOrder: z.number().int(),
  overrides: z.record(z.string().regex(/^[A-Z]{3}$/), z.number().min(0).max(1_000_000_000)),
  featuresAr: z.array(requiredText(500)).max(30),
  featuresEn: z.array(requiredText(500)).max(30),
  active: z.boolean(),
});

export const WeeklyPlanSchema = z.object({
  id: requiredText(64).optional(),
  titleAr: text(190).min(2),
  titleEn: text(190).min(2),
  weekNumber: z.number().int().positive().max(520).default(1),
  targetLevel: z.enum(LEVELS).optional(),
  subscriptionId: optionalUrl(requiredText(64)),
  libraryAccessGranted: z.boolean().default(true),
  notesAr: text(5000).optional(),
  notesEn: text(5000).optional(),
  days: z
    .array(
      z.object({
        dayNumber: z.number().int().positive(),
        titleAr: requiredText(),
        titleEn: requiredText(),
        isRestDay: z.boolean().optional(),
        restNotesAr: text(2000).optional(),
        restNotesEn: text(2000).optional(),
        exercises: z
          .array(
            z.object({
              exerciseId: text(100).optional(),
              titleAr: requiredText(),
              titleEn: requiredText(),
              sets: z.number().int().min(1).max(100),
              reps: requiredText(100),
              restSeconds: z.number().int().min(0).max(3600),
              notesAr: text(2000).optional(),
              notesEn: text(2000).optional(),
              videoUrl: optionalUrl(videoUrl),
              downloadUrl: optionalUrl(imageUrl),
              cuesAr: z.array(text(500)).max(30).optional(),
              cuesEn: z.array(text(500)).max(30).optional(),
            })
          )
          .max(50),
      })
    )
    .min(1)
    .max(14),
  active: z.boolean().default(true),
});

export const TransformationSchema = z.object({
  id: requiredText(100),
  clientNameAr: requiredText(150),
  clientNameEn: requiredText(150),
  durationAr: requiredText(100),
  durationEn: requiredText(100),
  quoteAr: requiredText(2000),
  quoteEn: requiredText(2000),
  beforePhoto: imageUrl,
  afterPhoto: imageUrl,
  videoUrl: optionalUrl(videoUrl),
  levelAchieved: requiredText(50),
  featured: z.boolean(),
});

export const QuizConfigSchema = z
  .object({
    intermediateThreshold: z.number().int().min(1).max(10_000),
    advancedThreshold: z.number().int().min(1).max(10_000),
    questions: z
      .array(
        z.object({
          id: requiredText(64),
          questionAr: requiredText(1000),
          questionEn: requiredText(1000),
          options: z
            .array(
              z.object({
                labelAr: requiredText(500),
                labelEn: requiredText(500),
                points: z.number().int().min(0).max(1000),
              })
            )
            .min(2)
            .max(20),
        })
      )
      .min(1)
      .max(50),
  })
  .refine((q) => q.intermediateThreshold < q.advancedThreshold, {
    message: "The advanced threshold must be higher than the intermediate one",
  });

export const SiteContentSchema = z.object({
  hero: z.object({
    badgeAr: text(),
    badgeEn: text(),
    titleAr: requiredText(),
    titleEn: requiredText(),
    subtitleAr: text(1000),
    subtitleEn: text(1000),
    ctaPrimaryAr: requiredText(100),
    ctaPrimaryEn: requiredText(100),
    ctaWhatsappAr: requiredText(100),
    ctaWhatsappEn: requiredText(100),
    heroImageUrl: imageUrl,
    heroVideoUrl: z.union([z.literal(""), videoUrl]),
  }),
  about: z.object({
    titleAr: requiredText(),
    titleEn: requiredText(),
    subtitleAr: text(500),
    subtitleEn: text(500),
    storyAr: requiredText(10_000),
    storyEn: requiredText(10_000),
    photoUrl: imageUrl,
    stats: z
      .array(
        z.object({ valueAr: text(50), valueEn: text(50), labelAr: text(100), labelEn: text(100) })
      )
      .max(12),
    timeline: z
      .array(
        z.object({
          year: text(50),
          titleAr: text(),
          titleEn: text(),
          descAr: text(2000),
          descEn: text(2000),
        })
      )
      .max(30),
  }),
  achievements: z
    .array(
      z.object({
        id: requiredText(100),
        medal: text(20),
        rankAr: text(100),
        rankEn: text(100),
        titleAr: requiredText(),
        titleEn: requiredText(),
        year: text(20),
        categoryAr: text(),
        categoryEn: text(),
      })
    )
    .max(100),
  howItWorks: z
    .array(
      z.object({
        step: text(10),
        titleAr: text(),
        titleEn: text(),
        descAr: text(1000),
        descEn: text(1000),
      })
    )
    .max(12),
  testimonials: z
    .array(
      z.object({
        id: requiredText(100),
        nameAr: requiredText(150),
        nameEn: requiredText(150),
        levelAr: text(),
        levelEn: text(),
        textAr: requiredText(3000),
        textEn: requiredText(3000),
        rating: z.number().int().min(1).max(5),
      })
    )
    .max(200),
  faqs: z
    .array(
      z.object({
        qAr: requiredText(500),
        qEn: requiredText(500),
        aAr: requiredText(3000),
        aEn: requiredText(3000),
      })
    )
    .max(50),
  contact: z.object({
    whatsappNumber: PhoneSchema,
    instagramUrl: linkUrl,
    tiktokUrl: linkUrl,
    youtubeUrl: linkUrl,
    email: z.union([z.literal(""), EmailSchema]),
  }),
});

const uniqueBy = <T,>(key: (item: T) => string) => (items: T[]) =>
  new Set(items.map(key)).size === items.length;

export const SiteUpdateSchema = z
  .object({
    siteConfig: SiteContentSchema,
    pricingPlans: z
      .array(PricingPlanSchema)
      .min(1)
      .max(50)
      .refine((plans) => plans.some((p) => p.active), "At least one plan must be active")
      .refine(uniqueBy((p: { slug: string }) => p.slug), "Plan slugs must be unique"),
    currencies: z
      .array(CurrencyConfigSchema)
      .min(1)
      .max(200)
      .refine(
        (list) => list.filter((c) => c.isDefault && c.enabled).length === 1 && list.filter((c) => c.isDefault).length === 1,
        "Exactly one enabled currency must be the default"
      )
      .refine((list) => list.find((c) => c.code === "EGP")?.rateFromEgp === 1, "EGP must keep a rate of 1"),
    exercises: z
      .array(ExerciseSchema)
      .max(500)
      .refine(uniqueBy((e: { slug: string }) => e.slug), "Two exercises have the same English title"),
    quizConfig: QuizConfigSchema,
    transformations: z.array(TransformationSchema).max(200),
  })
  .partial()
  .strict();
