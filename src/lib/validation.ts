import { z } from "zod";

const optionalHttpUrl = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val && val.length > 0 ? val : null))
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Invalid URL" }
  );

const mobileSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[^\d]/g, ""))
  .refine((v) => v.length >= 10 && v.length <= 15, {
    message: "Invalid mobile number",
  });

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(3).max(160).optional(),
    email: z.string().trim().min(3).max(160).optional(),
    password: z.string().min(1).max(200),
  })
  .refine((d) => Boolean(d.identifier || d.email), {
    message: "Email or mobile is required",
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(160).toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16).max(256),
  password: z.string().min(8).max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200).optional(),
  newPassword: z.string().min(8).max(200),
});

export const adminResetPasswordSchema = z.object({
  newPassword: z.string().min(8).max(200),
});

export const preferencesSchema = z.object({
  language: z.enum(["bn", "en"]).optional(),
  theme: z.enum(["light", "dark"]).optional(),
});

export const joinRequestSchema = z.object({
  ownerName: z.string().trim().min(2).max(100),
  restaurantName: z.string().trim().min(2).max(120),
  mobile: mobileSchema,
  address: z.string().trim().min(3).max(240),
  plan: z.enum(["BASIC", "STANDARD", "PRO"]),
});

export const paymentRequestSchema = z.object({
  senderMobile: mobileSchema,
  transactionId: z
    .string()
    .trim()
    .min(5)
    .max(64)
    .transform((v) => v.toUpperCase()),
});

export const superAdminReviewSchema = z.object({
  action: z.enum(["ACCEPT", "REJECT"]),
  note: z
    .string()
    .trim()
    .max(240)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  tempPassword: z.string().min(8).max(100).optional(),
});

export const superAdminRestaurantActionSchema = z.object({
  action: z.enum([
    "LOCK",
    "UNLOCK",
    "BAN_OWNER",
    "UNBAN_OWNER",
    "EXTEND_30",
    "CHANGE_PLAN",
    "RESET_OWNER_PASSWORD",
  ]),
  reason: z
    .string()
    .trim()
    .max(240)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  plan: z.enum(["BASIC", "STANDARD", "PRO"]).optional(),
  newPassword: z.string().min(8).max(200).optional(),
  paymentMethod: z.enum(["BKASH", "CASH", "MANUAL"]).optional(),
});

export const tableCreateSchema = z.object({
  number: z.coerce.number().int().min(1).max(999),
  labelBn: z.string().trim().min(1).max(80),
  labelEn: z.string().trim().min(1).max(80),
  capacity: z.coerce.number().int().min(1).max(40),
  status: z.enum(["FREE", "OCCUPIED", "BILL_PENDING"]).optional(),
});

export const tableUpdateSchema = z.object({
  number: z.coerce.number().int().min(1).max(999).optional(),
  labelBn: z.string().trim().min(1).max(80).optional(),
  labelEn: z.string().trim().min(1).max(80).optional(),
  capacity: z.coerce.number().int().min(1).max(40).optional(),
  status: z.enum(["FREE", "OCCUPIED", "BILL_PENDING"]).optional(),
});

export const categoryCreateSchema = z.object({
  nameBn: z.string().trim().min(1).max(80),
  nameEn: z.string().trim().min(1).max(80),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const categoryUpdateSchema = z.object({
  nameBn: z.string().trim().min(1).max(80).optional(),
  nameEn: z.string().trim().min(1).max(80).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

export const menuItemCreateSchema = z.object({
  categoryId: z.string().trim().min(1).max(64),
  nameBn: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  descriptionBn: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  descriptionEn: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  price: z.coerce.number().positive().max(1000000),
  photoUrl: optionalHttpUrl,
  isAvailable: z.boolean().default(true),
});

export const menuItemUpdateSchema = z.object({
  categoryId: z.string().trim().min(1).max(64).optional(),
  nameBn: z.string().trim().min(1).max(120).optional(),
  nameEn: z.string().trim().min(1).max(120).optional(),
  descriptionBn: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  descriptionEn: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  price: z.coerce.number().positive().max(1000000).optional(),
  photoUrl: optionalHttpUrl.optional(),
  isAvailable: z.boolean().optional(),
});

export const userCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z
      .string()
      .trim()
      .email()
      .max(160)
      .toLowerCase()
      .optional()
      .or(z.literal(""))
      .transform((v) => (v && v.length > 0 ? v : null)),
    mobile: z
      .string()
      .trim()
      .optional()
      .or(z.literal(""))
      .transform((v) => {
        if (!v) return null;
        const clean = v.replace(/[^\d]/g, "");
        return clean.length > 0 ? clean : null;
      })
      .refine((v) => v === null || (v.length >= 10 && v.length <= 15), {
        message: "Invalid mobile number",
      }),
    password: z.string().min(8).max(200),
    role: z.enum(["ADMIN", "MANAGER", "STAFF"]),
    staffPosition: z.enum(["WAITER", "CASHIER", "KITCHEN"]).optional().nullable(),
  })
  .refine((d) => Boolean(d.email || d.mobile), {
    message: "Email or mobile is required",
  });

export const userUpdateSchema = z.object({
  isBanned: z.boolean().optional(),
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(["ADMIN", "MANAGER", "STAFF"]).optional(),
  staffPosition: z.enum(["WAITER", "CASHIER", "KITCHEN"]).optional().nullable(),
  resetPassword: z.string().min(8).max(200).optional(),
});

export const settingsUpdateSchema = z.object({
  nameBn: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  addressBn: z
    .string()
    .trim()
    .max(240)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  addressEn: z
    .string()
    .trim()
    .max(240)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  phone: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  logoUrl: optionalHttpUrl,
  vatEnabled: z.boolean(),
  vatRate: z.coerce.number().min(0).max(100),
  currencySymbol: z.string().trim().min(1).max(8),
  defaultLanguage: z.enum(["bn", "en"]),
  receiptFooterBn: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  receiptFooterEn: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const ledgerCreateSchema = z.object({
  type: z.enum(["SALE", "EXPENSE"]),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  note: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  amount: z.coerce.number().positive().max(100000000),
});

export const ledgerUpdateSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  note: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  amount: z.coerce.number().positive().max(100000000).optional(),
});
