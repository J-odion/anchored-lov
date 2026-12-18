export interface ServicePackageOption {
  bookingKey: string;
  label: string;
  priceNgn: number;
  priceUsd: number;
  displayPrice: string;
  savings?: string;
}

export interface ServiceCatalogItem {
  id: string;
  title: string;
  bookingKey: string;
  priceDisplay: string;
  priceNgn: number;
  priceUsd: number;
  duration: string;
  description: string;
  benefits: string[];
  packages: ServicePackageOption[];
}

export const SERVICES_CATALOG: ServiceCatalogItem[] = [
  {
    id: "individual",
    title: "Individual Counseling",
    bookingKey: "Individual Counseling",
    priceDisplay: "$67",
    priceNgn: 100000,
    priceUsd: 67,
    duration: "90 min",
    description:
      "Confidential, faith-based support for relationship & emotional healing, personal growth & self-discovery, emotional wellness & recovery, and family & life adjustment.",
    benefits: [
      "Relationship & Emotional healing",
      "Personal Growth & Self-discovery",
      "Emotional wellness & Recovery",
      "Family & Life Adjustment",
      "Christ-centered guidance and biblical wisdom",
    ],
    packages: [
      {
        bookingKey: "Individual Counseling",
        label: "Single Session (90 min)",
        priceNgn: 100000,
        priceUsd: 67,
        displayPrice: "$67",
      },
      {
        bookingKey: "Individual Counseling (6-session package)",
        label: "6-Session Package",
        priceNgn: 540000,
        priceUsd: 360,
        displayPrice: "$360",
        savings: "Save ₦60,000",
      },
      {
        bookingKey: "Individual Counseling (12-session healing journey)",
        label: "12-Session Healing Journey",
        priceNgn: 1000000,
        priceUsd: 667,
        displayPrice: "$667",
        savings: "Save ₦200,000",
      },
    ],
  },
  {
    id: "premarital",
    title: "Premarital Counseling",
    bookingKey: "Premarital Counseling",
    priceDisplay: "$80",
    priceNgn: 120000,
    priceUsd: 80,
    duration: "90 min",
    description:
      "Biblical and practical guidance to prepare couples for a strong, lasting covenant marriage.",
    benefits: [
      "Communication skills development",
      "Conflict resolution strategies",
      "Financial planning discussions",
      "Intimacy and expectations alignment",
      "Spiritual foundation for marriage",
    ],
    packages: [
      {
        bookingKey: "Premarital Counseling",
        label: "Single Session (90 min)",
        priceNgn: 120000,
        priceUsd: 80,
        displayPrice: "$80",
      },
      {
        bookingKey: "Premarital Counseling (4-session package)",
        label: "4-Session Package",
        priceNgn: 440000,
        priceUsd: 293,
        displayPrice: "$293",
        savings: "Save ₦40,000",
      },
      {
        bookingKey: "Premarital Counseling (8-session package)",
        label: "8-Session Package",
        priceNgn: 840000,
        priceUsd: 560,
        displayPrice: "$560",
        savings: "Save ₦120,000",
      },
    ],
  },
  {
    id: "newlywed",
    title: "Newlywed Marriage Foundation Counseling",
    bookingKey: "Newlywed Marriage Foundation Counseling",
    priceDisplay: "$87",
    priceNgn: 130000,
    priceUsd: 87,
    duration: "90 min",
    description:
      "Intentional early-marriage guidance helping newlyweds build healthy rhythms, navigate first-year adjustments, and establish a Christ-centered home.",
    benefits: [
      "Navigating first-year transition & expectations",
      "Healthy communication & conflict habits",
      "Blending family traditions & in-law boundaries",
      "Financial alignment & shared life goals",
      "Deepening emotional & spiritual intimacy",
    ],
    packages: [
      {
        bookingKey: "Newlywed Marriage Foundation Counseling",
        label: "Single Session (90 min)",
        priceNgn: 130000,
        priceUsd: 87,
        displayPrice: "$87",
      },
      {
        bookingKey: "Newlywed Marriage Foundation (4-session package)",
        label: "4-Session Package",
        priceNgn: 480000,
        priceUsd: 320,
        displayPrice: "$320",
        savings: "Save ₦40,000",
      },
      {
        bookingKey: "Newlywed Marriage Foundation (8-session package)",
        label: "8-Session Package",
        priceNgn: 920000,
        priceUsd: 613,
        displayPrice: "$613",
        savings: "Save ₦120,000",
      },
    ],
  },
  {
    id: "couples",
    title: "Marriage & Couples Counseling",
    bookingKey: "Marriage & Couples Counseling",
    priceDisplay: "$100",
    priceNgn: 150000,
    priceUsd: 100,
    duration: "90 min",
    description:
      "Helping couples restore communication, rebuild trust, and strengthen intimacy with Christ at the center.",
    benefits: [
      "Rebuild broken trust",
      "Improve communication patterns",
      "Rekindle emotional and physical intimacy",
      "Navigate infidelity or betrayal",
      "Strengthen spiritual connection",
    ],
    packages: [
      {
        bookingKey: "Marriage & Couples Counseling",
        label: "Single Session (90 min)",
        priceNgn: 150000,
        priceUsd: 100,
        displayPrice: "$100",
      },
      {
        bookingKey: "Marriage & Couples (6-session package)",
        label: "6-Session Package",
        priceNgn: 825000,
        priceUsd: 550,
        displayPrice: "$550",
        savings: "Save ₦75,000",
      },
      {
        bookingKey: "Marriage & Couples (12-session Relationship Renewal)",
        label: "12-Session Relationship Renewal",
        priceNgn: 1500000,
        priceUsd: 1000,
        displayPrice: "$1,000",
        savings: "Save ₦300,000",
      },
    ],
  },
  {
    id: "family",
    title: "Family Life Counseling",
    bookingKey: "Family Life Counseling",
    priceDisplay: "$133",
    priceNgn: 200000,
    priceUsd: 133,
    duration: "90 min",
    description:
      "Support for parents, children, and blended families to foster unity, peace, and healthy relationships.",
    benefits: [
      "Parent–child relationship improvement",
      "Sibling conflict resolution",
      "Blended family integration",
      "Parenting strategy development",
      "Family communication enhancement",
    ],
    packages: [
      {
        bookingKey: "Family Life Counseling",
        label: "Single Session (90 min)",
        priceNgn: 200000,
        priceUsd: 133,
        displayPrice: "$133",
      },
      {
        bookingKey: "Family Life (6-session package)",
        label: "6-Session Package",
        priceNgn: 1100000,
        priceUsd: 733,
        displayPrice: "$733",
        savings: "Save ₦100,000",
      },
      {
        bookingKey: "Family Life (12-session Family Harmony)",
        label: "12-Session Family Harmony",
        priceNgn: 2000000,
        priceUsd: 1333,
        displayPrice: "$1,333",
        savings: "Save ₦400,000",
      },
    ],
  },
  {
    id: "faith",
    title: "Faith & Life Counseling",
    bookingKey: "Faith & Life Counseling",
    priceDisplay: "$67",
    priceNgn: 100000,
    priceUsd: 67,
    duration: "90 min",
    description:
      "Empowering individuals to walk in purpose, navigate spiritual transitions, and align life decisions with God's divine plan.",
    benefits: [
      "Purpose discovery and clarity",
      "Life transition navigation",
      "Goal setting and achievement",
      "Spiritual alignment coaching",
      "Career and calling guidance",
    ],
    packages: [
      {
        bookingKey: "Faith & Life Counseling",
        label: "1:1 Faith & Life Session (90 min)",
        priceNgn: 100000,
        priceUsd: 67,
        displayPrice: "$67",
      },
    ],
  },
  {
    id: "online",
    title: "Online Counseling",
    bookingKey: "Online Counseling",
    priceDisplay: "$67",
    priceNgn: 100000,
    priceUsd: 67,
    duration: "Anywhere",
    description:
      "Distance is no barrier to healing. Safe, confidential, virtual sessions for clients worldwide.",
    benefits: [
      "Convenient from home",
      "Flexible scheduling across time zones",
      "Same clinical depth as in-person",
      "Accessible globally",
      "Secure & confidential video platform",
    ],
    packages: [
      {
        bookingKey: "Online Counseling",
        label: "Virtual Session (Zoom / Google Meet)",
        priceNgn: 100000,
        priceUsd: 67,
        displayPrice: "$67",
      },
    ],
  },
];

export function findServiceByBookingKey(bookingKey: string): {
  service: ServiceCatalogItem;
  pkg: ServicePackageOption;
} | null {
  if (!bookingKey) return null;
  for (const svc of SERVICES_CATALOG) {
    const matchedPkg = svc.packages.find((p) => p.bookingKey === bookingKey);
    if (matchedPkg) return { service: svc, pkg: matchedPkg };
    if (svc.title === bookingKey || svc.bookingKey === bookingKey) {
      return { service: svc, pkg: svc.packages[0] };
    }
  }
  return null;
}
