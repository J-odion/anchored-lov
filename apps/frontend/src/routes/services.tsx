import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  Clock,
  Compass,
  Gem,
  Globe,
  Heart,
  HeartHandshake,
  HelpCircle,
  Shield,
  User,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";

const DEFAULT_RATE = 1500;

interface ServiceItem {
  icon: any;
  title: string;
  ngn: number;
  duration: string;
  desc: string;
  benefits: string[];
  packages: { label: string; ngn: number; savingsNgn?: number }[];
}

const services: ServiceItem[] = [
  {
    icon: User,
    title: "Individual Counseling",
    ngn: 100000,
    duration: "90 min",
    desc: "Confidential, faith-based support tailored for personal healing, identity clarity, and emotional resilience through every season of life.",
    benefits: [
      "Relationship & Emotional healing",
      "Personal Growth & Self-discovery",
      "Emotional wellness & Recovery",
      "Family & Life Adjustment",
      "Christ-centered guidance and biblical wisdom",
      "Safe, confidential space to process emotions",
    ],
    packages: [
      { label: "6-session package", ngn: 540000, savingsNgn: 60000 },
      { label: "12-session healing journey", ngn: 1000000, savingsNgn: 200000 },
    ],
  },
  {
    icon: HeartHandshake,
    title: "Premarital Counseling",
    ngn: 120000,
    duration: "90 min",
    desc: "Biblical and practical guidance to prepare engaged and courting couples for a strong, lasting covenant marriage.",
    benefits: [
      "Communication skills development",
      "Conflict resolution strategies",
      "Financial planning discussions",
      "Intimacy and expectations alignment",
      "Spiritual foundation for marriage",
    ],
    packages: [
      { label: "4-session package", ngn: 440000, savingsNgn: 40000 },
      { label: "8-session package", ngn: 840000, savingsNgn: 120000 },
    ],
  },
  {
    icon: Gem,
    title: "Newlywed Marriage Foundation Counseling",
    ngn: 130000,
    duration: "90 min",
    desc: "Intentional early-marriage guidance helping newlyweds build healthy rhythms, navigate first-year adjustments, and establish a Christ-centered home.",
    benefits: [
      "Navigating first-year transition & expectations",
      "Healthy communication & conflict habits",
      "Blending family traditions & in-law boundaries",
      "Financial alignment & shared life goals",
      "Deepening emotional & spiritual intimacy",
    ],
    packages: [
      { label: "4-session package", ngn: 480000, savingsNgn: 40000 },
      { label: "8-session package", ngn: 920000, savingsNgn: 120000 },
    ],
  },
  {
    icon: Heart,
    title: "Marriage & Couples Counseling",
    ngn: 150000,
    duration: "90 min",
    desc: "Helping couples restore communication, rebuild trust, and strengthen intimacy with Christ at the center.",
    benefits: [
      "Rebuild broken trust",
      "Improve communication patterns",
      "Rekindle emotional and physical intimacy",
      "Navigate infidelity or betrayal",
      "Strengthen spiritual connection",
    ],
    packages: [
      { label: "6-session package", ngn: 825000, savingsNgn: 75000 },
      {
        label: "12-session Relationship Renewal",
        ngn: 1500000,
        savingsNgn: 300000,
      },
    ],
  },
  {
    icon: Users,
    title: "Family Life Counseling",
    ngn: 200000,
    duration: "90 min",
    desc: "Support for parents, children, and blended families to foster unity, peace, and healthy relationships.",
    benefits: [
      "Parent–child relationship improvement",
      "Sibling conflict resolution",
      "Blended family integration",
      "Parenting strategy development",
      "Family communication enhancement",
    ],
    packages: [
      { label: "6-session package", ngn: 1100000, savingsNgn: 100000 },
      { label: "12-session Family Harmony", ngn: 2000000, savingsNgn: 400000 },
    ],
  },
  {
    icon: Compass,
    title: "Faith & Life Counseling",
    ngn: 100000,
    duration: "90 min",
    desc: "Empowering individuals to walk in purpose, navigate spiritual transitions, and align life decisions with God's divine plan.",
    benefits: [
      "Purpose discovery and clarity",
      "Life transition navigation",
      "Goal setting and achievement",
      "Spiritual alignment coaching",
      "Career and calling guidance",
    ],
    packages: [],
  },
  {
    icon: Globe,
    title: "Online Counseling",
    ngn: 100000,
    duration: "Anywhere",
    desc: "Distance is no barrier to healing. Safe, confidential, virtual sessions via Zoom or Google Meet for clients worldwide.",
    benefits: [
      "Convenient from home",
      "Flexible scheduling across time zones",
      "Same clinical depth as in-person",
      "Accessible globally",
      "Secure & confidential video platform",
    ],
    packages: [],
  },
];

const faqs = [
  {
    q: "Are sessions completely confidential?",
    a: "Yes. Everything shared in consultation and counseling sessions is held in strict confidence in line with professional counseling ethics.",
  },
  {
    q: "How do online sessions work?",
    a: "Once your booking is confirmed, you receive a private Zoom or Google Meet link along with a brief welcome package prior to our first session.",
  },
  {
    q: "Can we upgrade from a single session to a multi-session package?",
    a: "Absolutely. Many individuals and couples start with one session and transition into a 4-, 6-, or 12-session healing package.",
  },
  {
    q: "Do I have to live in Nigeria to book?",
    a: "Not at all. We counsel individuals, couples, and families worldwide with flexible scheduling across time zones.",
  },
];

export default function Services() {
  const { data: publicSettings } = useQuery<{ usdToNgnRate?: number }>({
    queryKey: ["public", "settings"],
    queryFn: async () => (await api.get("/settings/public")).data,
    staleTime: 60_000,
  });

  const rate = publicSettings?.usdToNgnRate || DEFAULT_RATE;
  const formatUsd = (ngn: number) => `$${Math.round(ngn / rate).toLocaleString()}`;

  return (
    <>
      <section className="hero-glow border-b border-border/50">
        <div className="container-px mx-auto max-w-7xl pt-20 pb-16 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-maroon/20 bg-card/80 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-maroon">
            Our Services
          </div>
          <h1 className="mt-5 font-display text-5xl sm:text-6xl text-balance">
            Comprehensive counseling, <em className="text-maroon">tailored to you</em>
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-muted-foreground text-lg leading-relaxed">
            Seven specialized practice areas delivered with clinical excellence, compassion, and Christ-centered care.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Prices shown in USD with NGN equivalents (at ₦{rate.toLocaleString()} / $1).
          </p>
        </div>
      </section>

      <section className="container-px mx-auto max-w-7xl py-16 space-y-8">
        {services.map((s, i) => (
          <article
            key={s.title}
            className={`grid lg:grid-cols-12 gap-8 lg:gap-12 rounded-[2.25rem] p-8 lg:p-12 border card-elevated ${
              i % 2
                ? "bg-card border-border/70"
                : "bg-maroon/[0.035] border-maroon/15"
            }`}
          >
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-maroon text-cream shadow-soft">
                    <s.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-3xl text-foreground">
                      {s.title}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="font-semibold text-maroon">
                        {formatUsd(s.ngn)}/session
                      </span>
                      <span className="text-xs font-medium text-ember bg-ember/10 px-2 py-0.5 rounded-full">
                        ₦{s.ngn.toLocaleString()}/session
                      </span>
                      <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                        <Clock className="h-3.5 w-3.5 text-ember" /> {s.duration}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="mt-6 text-foreground/80 leading-relaxed">{s.desc}</p>

                {s.packages.length > 0 && (
                  <div className="mt-7 rounded-2xl bg-card border border-border/80 p-5">
                    <div className="text-xs uppercase tracking-[0.2em] text-ember font-semibold mb-3">
                      Available Packages
                    </div>
                    <ul className="space-y-2 text-sm">
                      {s.packages.map((p) => (
                        <li
                          key={p.label}
                          className="text-foreground/85 flex items-start gap-2"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-maroon shrink-0 mt-2" />
                          <span>
                            {p.label}:{" "}
                            <strong className="text-maroon">
                              {formatUsd(p.ngn)}
                            </strong>{" "}
                            <span className="text-muted-foreground text-xs">
                              (₦{p.ngn.toLocaleString()}
                              {p.savingsNgn
                                ? ` · save ₦${p.savingsNgn.toLocaleString()}`
                                : ""}
                              )
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-7">
                <Link
                  to={`/book?service=${encodeURIComponent(s.title)}`}
                  className="inline-flex items-center gap-2 rounded-full bg-maroon text-primary-foreground px-7 py-3 text-sm font-medium hover:bg-maroon/90 transition shadow-soft"
                >
                  Book this service <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 lg:border-l lg:border-border/60 lg:pl-10 flex flex-col justify-center">
              <div className="text-xs uppercase tracking-[0.2em] text-maroon font-semibold mb-5">
                Key Focus & Outcomes
              </div>
              <ul className="grid sm:grid-cols-2 gap-4">
                {s.benefits.map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-3 rounded-2xl bg-card/70 border border-border/50 p-4 text-sm text-foreground/85"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ember/20 text-ember">
                      <Check className="h-3 w-3" />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </section>

      {/* SESSION DETAILS + FAQ */}
      <section className="container-px mx-auto max-w-6xl pb-24 space-y-12">
        <div className="rounded-[2.25rem] bg-ink text-cream p-10 lg:p-14 relative overflow-hidden">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-maroon/40 blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-ember font-semibold">
              <Shield className="h-4 w-4" /> Clinical Standards
            </div>
            <h3 className="mt-3 font-display text-3xl sm:text-4xl">
              What every session includes
            </h3>
            <ul className="mt-7 grid sm:grid-cols-2 gap-4 text-cream/85 text-sm">
              <li className="flex gap-3">
                <Check className="h-5 w-5 text-ember shrink-0" /> All sessions available virtually via Zoom or Google Meet
              </li>
              <li className="flex gap-3">
                <Check className="h-5 w-5 text-ember shrink-0" /> Safe, confidential, faith-based clinical approach
              </li>
              <li className="flex gap-3">
                <Check className="h-5 w-5 text-ember shrink-0" /> Flexible scheduling across international time zones
              </li>
              <li className="flex gap-3">
                <Check className="h-5 w-5 text-ember shrink-0" /> Initial 15-minute consultation to align on your goals
              </li>
            </ul>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-ember font-semibold mb-3">
            <HelpCircle className="h-4 w-4" /> Common Questions
          </div>
          <h3 className="font-display text-3xl sm:text-4xl mb-8">
            Before your first session
          </h3>
          <div className="grid md:grid-cols-2 gap-5">
            {faqs.map((item) => (
              <div
                key={item.q}
                className="rounded-3xl bg-card border border-border/70 p-6"
              >
                <h4 className="font-display text-lg text-maroon">{item.q}</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
