import { PrismaClient, Role, StaffPosition, TableStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // 1. Seed Super Admin strictly from .env (never hardcoded passwords)
  const superEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const superPassword = process.env.SUPER_ADMIN_PASSWORD?.trim();
  const superName = process.env.SUPER_ADMIN_NAME?.trim() || "Super Admin (Owner)";

  if (superEmail && superPassword) {
    const superHash = await bcrypt.hash(superPassword, 12);
    await prisma.user.upsert({
      where: { email: superEmail },
      update: { role: Role.SUPER_ADMIN, isBanned: false, deletedAt: null },
      create: {
        restaurantId: null,
        name: superName,
        email: superEmail,
        passwordHash: superHash,
        role: Role.SUPER_ADMIN,
        language: "bn",
        theme: "light",
      },
    });
    console.log(`Super Admin ready for ${superEmail}`);
  } else {
    console.log(
      "SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD not set in .env — skipping Super Admin seed."
    );
  }

  // 2. Ensure sample restaurant exists with active 30-day subscription
  const now = new Date();
  const plus30 = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 30);

  const existing = await prisma.restaurant.findFirst();
  const restaurant =
    existing ??
    (await prisma.restaurant.create({
      data: {
        nameBn: "রসনা ভোজ",
        nameEn: "Rosona Bhoj",
        ownerName: "রেস্টুরেন্ট মালিক (Admin)",
        ownerMobile: "01700000001",
        addressBn: "ধানমন্ডি, ঢাকা (সেটিংস থেকে পরিবর্তন করুন)",
        addressEn: "Dhanmondi, Dhaka (update in Settings)",
        phone: "01700000001",
        vatEnabled: false,
        vatRate: 5,
        receiptFooterBn: "ধন্যবাদ, আবার আসবেন।",
        receiptFooterEn: "Thank you, please visit again.",
        defaultLanguage: "bn",
        currencySymbol: "৳",
        plan: "STANDARD",
        monthlyPrice: 1499,
        status: "ACTIVE",
        isLocked: false,
        subscriptionStartsAt: now,
        subscriptionEndsAt: plus30,
      },
    }));

  // Demo accounts for the sample restaurant — change passwords after first login
  const demoUsers = [
    {
      name: "রেস্টুরেন্ট মালিক (Admin)",
      email: "admin@rosona.local",
      mobile: "01700000001",
      password: "ChangeMe#Admin1",
      role: Role.ADMIN,
      staffPosition: null as StaffPosition | null,
    },
    {
      name: "ম্যানেজার (Manager)",
      email: "manager@rosona.local",
      mobile: "01700000002",
      password: "ChangeMe#Manager1",
      role: Role.MANAGER,
      staffPosition: null as StaffPosition | null,
    },
    {
      name: "ওয়েটার (Waiter)",
      email: "staff@rosona.local",
      mobile: "01700000003",
      password: "ChangeMe#Staff1",
      role: Role.STAFF,
      staffPosition: StaffPosition.WAITER,
    },
  ];

  for (const u of demoUsers) {
    const passwordHash = await bcrypt.hash(u.password, 12);
    await prisma.user.upsert({
      where: { email: u.email },
      update: { mobile: u.mobile },
      create: {
        restaurantId: restaurant.id,
        name: u.name,
        email: u.email,
        mobile: u.mobile,
        passwordHash,
        role: u.role,
        staffPosition: u.staffPosition,
        language: "bn",
        theme: "light",
      },
    });
  }

  const catCount = await prisma.category.count({ where: { restaurantId: restaurant.id } });
  if (catCount === 0) {
    const categoriesData = [
      {
        nameBn: "বিরিয়ানি ও পোলাও",
        nameEn: "Biryani & Polao",
        sortOrder: 1,
        items: [
          {
            nameBn: "কাচ্চি বিরিয়ানি",
            nameEn: "Kacchi Biryani",
            descriptionBn: "বাসমতী চাল, খাসির মাংস, আলু ও শাহী মসলা",
            descriptionEn: "Basmati rice, mutton, potato and royal spices",
            price: 380,
            isAvailable: true,
          },
          {
            nameBn: "চিকেন দম বিরিয়ানি",
            nameEn: "Chicken Dum Biryani",
            descriptionBn: "সুগন্ধি চাল ও ম্যারিনেট করা মুরগির রোস্ট",
            descriptionEn: "Fragrant rice with slow-cooked spiced chicken",
            price: 260,
            isAvailable: true,
          },
          {
            nameBn: "তেহারি (গরু)",
            nameEn: "Beef Tehari",
            descriptionBn: "সরিষার তেল ও কাঁচামরিচে রান্না পুরান ঢাকার তেহারি",
            descriptionEn: "Old Dhaka style beef tehari with mustard oil",
            price: 240,
            isAvailable: true,
          },
        ],
      },
      {
        nameBn: "ভাত ও ভর্তা",
        nameEn: "Rice & Bhorta",
        sortOrder: 2,
        items: [
          {
            nameBn: "সাদা ভাত",
            nameEn: "Steamed Rice",
            descriptionBn: "গরম মিনিকেট চালের ভাত (প্রতি প্লেট)",
            descriptionEn: "Hot steamed miniket rice (per plate)",
            price: 40,
            isAvailable: true,
          },
          {
            nameBn: "আলু ভর্তা",
            nameEn: "Aloo Bhorta",
            descriptionBn: "সরিষার তেল, ভাজা মরিচ ও পেঁয়াজ",
            descriptionEn: "Mashed potato with mustard oil and roasted chili",
            price: 35,
            isAvailable: true,
          },
          {
            nameBn: "ইলিশ ভাজা",
            nameEn: "Fried Hilsa",
            descriptionBn: "হলুদ-মরিচে ভাজা এক পিস পদ্মার ইলিশ",
            descriptionEn: "Golden pan-fried hilsa steak",
            price: 320,
            isAvailable: false,
          },
        ],
      },
      {
        nameBn: "পানীয়",
        nameEn: "Drinks",
        sortOrder: 3,
        items: [
          {
            nameBn: "বোরহানি",
            nameEn: "Borhani",
            descriptionBn: "দই, পুদিনা ও জিরার ঠান্ডা বোরহানি",
            descriptionEn: "Chilled spiced yogurt drink with mint",
            price: 70,
            isAvailable: true,
          },
          {
            nameBn: "লেবুর শরবত",
            nameEn: "Lemon Shorbot",
            descriptionBn: "তাজা লেবু ও বিট লবণ",
            descriptionEn: "Fresh lime with black salt",
            price: 50,
            isAvailable: true,
          },
        ],
      },
    ];

    for (const c of categoriesData) {
      const createdCat = await prisma.category.create({
        data: {
          restaurantId: restaurant.id,
          nameBn: c.nameBn,
          nameEn: c.nameEn,
          sortOrder: c.sortOrder,
        },
      });
      await prisma.menuItem.createMany({
        data: c.items.map((item) => ({
          restaurantId: restaurant.id,
          categoryId: createdCat.id,
          nameBn: item.nameBn,
          nameEn: item.nameEn,
          descriptionBn: item.descriptionBn,
          descriptionEn: item.descriptionEn,
          price: item.price,
          isAvailable: item.isAvailable,
        })),
      });
    }
  }

  const tableCount = await prisma.diningTable.count({ where: { restaurantId: restaurant.id } });
  if (tableCount === 0) {
    const tables = [
      { number: 1, labelBn: "টেবিল ১", labelEn: "Table 1", capacity: 4, status: TableStatus.FREE },
      { number: 2, labelBn: "টেবিল ২", labelEn: "Table 2", capacity: 4, status: TableStatus.FREE },
      { number: 3, labelBn: "টেবিল ৩", labelEn: "Table 3", capacity: 2, status: TableStatus.OCCUPIED },
      { number: 4, labelBn: "টেবিল ৪", labelEn: "Table 4", capacity: 6, status: TableStatus.FREE },
      { number: 5, labelBn: "টেবিল ৫", labelEn: "Table 5", capacity: 4, status: TableStatus.BILL_PENDING },
      { number: 6, labelBn: "টেবিল ৬", labelEn: "Table 6", capacity: 4, status: TableStatus.FREE },
      { number: 7, labelBn: "টেবিল ৭ (পারিবারিক)", labelEn: "Table 7 (Family)", capacity: 8, status: TableStatus.FREE },
      { number: 8, labelBn: "টেবিল ৮", labelEn: "Table 8", capacity: 2, status: TableStatus.FREE },
    ];
    await prisma.diningTable.createMany({
      data: tables.map((t) => ({
        restaurantId: restaurant.id,
        ...t,
      })),
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
