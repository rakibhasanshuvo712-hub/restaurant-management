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

export const loginSchema = z.object({
  email: z.string().trim().email().max(160).toLowerCase(),
  password: z.string().min(1).max(200),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(160).toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16).max(256),
  password: z.string().min(8).max(200),
});

export const preferencesSchema = z.object({
  language: z.enum(["bn", "en"]).optional(),
  theme: z.enum(["light", "dark"]).optional(),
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

export const userCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160).toLowerCase(),
  password: z.string().min(8).max(200),
  role: z.enum(["ADMIN", "MANAGER", "STAFF"]),
  staffPosition: z.enum(["WAITER", "CASHIER", "KITCHEN"]).optional().nullable(),
});

export const userUpdateSchema = z.object({
  isBanned: z.boolean().optional(),
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(["ADMIN", "MANAGER", "STAFF"]).optional(),
  staffPosition: z.enum(["WAITER", "CASHIER", "KITCHEN"]).optional().nullable(),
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
