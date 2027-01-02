export const BKASH_PAYMENT_NUMBER = "01319-124986";
export const SUPPORT_PHONE_NUMBER = "01319-124986";
export const SUBSCRIPTION_DAYS = 30;
export const EXPIRY_WARNING_DAYS = 7;

export type PlanKey = "BASIC" | "STANDARD" | "PRO";

export const SUBSCRIPTION_PLANS: Record<
  PlanKey,
  {
    key: PlanKey;
    price: number;
    nameBn: string;
    nameEn: string;
    descBn: string;
    descEn: string;
  }
> = {
  BASIC: {
    key: "BASIC",
    price: 999,
    nameBn: "বেসিক",
    nameEn: "Basic",
    descBn: "ছোট রেস্তোরাঁ — টেবিল ও মেনু",
    descEn: "Small restaurant — tables & menu",
  },
  STANDARD: {
    key: "STANDARD",
    price: 1499,
    nameBn: "স্ট্যান্ডার্ড",
    nameEn: "Standard",
    descBn: "সব ফিচার — হিসাব খাতা ও গ্রাফ সহ",
    descEn: "All features — ledger & analytics",
  },
  PRO: {
    key: "PRO",
    price: 2499,
    nameBn: "প্রো",
    nameEn: "Pro",
    descBn: "বড় রেস্তোরাঁ — অগ্রাধিকার সাপোর্ট সহ",
    descEn: "Larger restaurant — priority support",
  },
};

export function normalizeMobile(input: string): string {
  return input.replace(/[^\d]/g, "");
}

export function computeDaysLeft(endsAt: Date | string | null | undefined): number {
  if (!endsAt) return 0;
  const end = typeof endsAt === "string" ? new Date(endsAt) : endsAt;
  const diffMs = end.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isSubscriptionExpired(endsAt: Date | string | null | undefined): boolean {
  if (!endsAt) return false;
  const end = typeof endsAt === "string" ? new Date(endsAt) : endsAt;
  return end.getTime() < Date.now();
}
