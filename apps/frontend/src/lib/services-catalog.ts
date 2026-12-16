export interface ServicePackageOption {
  bookingKey: string;
  label: string;
  priceUsd: number;
  displayPrice: string;
  savings?: string;
}

export interface ServiceCatalogItem {
  id: string;
  title: string;
  bookingKey: string;
  priceDisplay: string;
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
    priceDisplay: "$50",
    priceUsd: 50,
    duration: "90 min",
    description:
      "Confidential, faith-based support for personal struggles such as stress, grief, trauma, anxiety, and spiritual growth.",
    benefits: [
      "Safe, confidential space to process emotions",
      "Christ-centered guidance and biblical wisdom",
      "Personalized healing strategies",
      "Support through life transitions",
      "Spiritual growth and renewal",
    ],
    packages: [
      {
        bookingKey: "Individual Counseling",
        label: "Single Session (90 min)",
        priceUsd: 50,
        displayPrice: "$50",
      },
      {
        bookingKey: "Individual Counseling (6-session package)",
        label: "6-Session Package",
        priceUsd: 270,
        displayPrice: "$270",
        savings: "Save $30",
      },
      {
        bookingKey: "Individual Counseling (12-session healing journey)",
        label: "12-Session Healing Journey",
        priceUsd: 500,
        displayPrice: "$500",
        savings: "Save $100",
      },
    ],
  },
  {
    id: "premarital",
    title: "Premarital Counseling",
    bookingKey: "Premarital Counseling",
    priceDisplay: "$30",
    priceUsd: 30,
    duration: "90 min",
    description:
      "Biblical and practical guidance to prepare couples for a strong, lasting marriage.",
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
        priceUsd: 30,
        displayPrice: "$30",
      },
      {
        bookingKey: "Premarital Counseling (4-session package)",
        label: "4-Session Package",
        priceUsd: 100,
        displayPrice: "$100",
        savings: "Save $20",
      },
      {
        bookingKey: "Premarital Counseling (8-session package)",
        label: "8-Session Package",
        priceUsd: 200,
        displayPrice: "$200",
        savings: "Save $40",
      },
    ],
  },
  {
    id: "couples",
    title: "Marriage & Couples Counseling",
    bookingKey: "Marriage & Couples Counseling",
    priceDisplay: "$100",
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
        priceUsd: 100,
        displayPrice: "$100",
      },
      {
        bookingKey: "Marriage & Couples (6-session package)",
        label: "6-Session Package",
        priceUsd: 550,
        displayPrice: "$550",
        savings: "Save $50",
      },
      {
        bookingKey: "Marriage & Couples (12-session Relationship Renewal)",
        label: "12-Session Relationship Renewal",
        priceUsd: 1000,
        displayPrice: "$1,000",
        savings: "Save $200",
      },
    ],
  },
  {
    id: "family",
    title: "Family Life Counseling",
    bookingKey: "Family Life Counseling",
    priceDisplay: "$150",
    priceUsd: 150,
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
        priceUsd: 150,
        displayPrice: "$150",
      },
      {
        bookingKey: "Family Life (6-session package)",
        label: "6-Session Package",
        priceUsd: 800,
        displayPrice: "$800",
        savings: "Save $100",
      },
      {
        bookingKey: "Family Life (12-session Family Harmony)",
        label: "12-Session Family Harmony",
        priceUsd: 1500,
        displayPrice: "$1,500",
        savings: "Save $300",
      },
    ],
  },
  {
    id: "coaching",
    title: "Faith & Life Coaching",
    bookingKey: "Faith & Life Coaching",
    priceDisplay: "$50 (Custom Base)",
    priceUsd: 50,
    duration: "Flexible",
    description:
      "Empowering individuals to walk in purpose and alignment with God's divine plan.",
    benefits: [
      "Purpose discovery and clarity",
      "Life transition navigation",
      "Goal setting and achievement",
      "Spiritual alignment coaching",
      "Career and calling guidance",
    ],
    packages: [
      {
        bookingKey: "Faith & Life Coaching",
        label: "1:1 Coaching Session (Base)",
        priceUsd: 50,
        displayPrice: "$50",
      },
    ],
  },
  {
    id: "online",
    title: "Online Counseling",
    bookingKey: "Online Counseling",
    priceDisplay: "$30 (Flexible Base)",
    priceUsd: 30,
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
        priceUsd: 30,
        displayPrice: "$30",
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
