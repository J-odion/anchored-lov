import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Compass,
  Gem,
  Globe,
  Heart,
  HeartHandshake,
  Leaf,
  Lock,
  Quote,
  Shield,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";

const HERO_SLIDES = [
  {
    src: "/session.jpeg",
    caption: "Safe, Compassionate Care",
    sub: "One-on-One & Couples Sessions",
  },
  {
    src: "/office.jpeg",
    caption: "A Sanctuary for Healing",
    sub: "Warm · Private · Welcoming",
  },
  {
    src: "/lead.jpeg",
    caption: "Faith-Centered Guidance",
    sub: "Biblical Wisdom & Clinical Depth",
  },
  {
    src: "/sess.jpeg",
    caption: "Restoring Every Home",
    sub: "Marriage · Family · Renewal",
  },
  {
    src: "/us.jpeg",
    caption: "Walking Together in Love",
    sub: "Anchored in Grace & Purpose",
  },
];
const COUNSELOR_IMG = "/meet.jpeg";
const DEFAULT_RATE = 1500;

const services = [
  {
    icon: User,
    title: "Individual Counseling",
    ngn: 100000,
    desc: "Relationship & emotional healing, personal growth & self-discovery, emotional wellness & recovery, and family & life adjustment.",
  },
  {
    icon: HeartHandshake,
    title: "Premarital Counseling",
    ngn: 120000,
    desc: "Biblical and practical guidance to prepare couples for a strong, lasting marriage.",
  },
  {
    icon: Gem,
    title: "Newlywed Marriage Foundation",
    bookingKey: "Newlywed Marriage Foundation Counseling",
    ngn: 130000,
    desc: "Dedicated foundation support for newly married couples navigating early-years adjustments, communication, and unity.",
  },
  {
    icon: Heart,
    title: "Marriage & Couples",
    bookingKey: "Marriage & Couples Counseling",
    ngn: 150000,
    desc: "Restore communication, rebuild trust, and strengthen intimacy with Christ at the center.",
  },
  {
    icon: Users,
    title: "Family Life",
    bookingKey: "Family Life Counseling",
    ngn: 200000,
    desc: "Support for parents, children, and blended families to foster unity and peace.",
  },
  {
    icon: Compass,
    title: "Faith & Life Counseling",
    ngn: 100000,
    desc: "Walk in purpose, align goals with God's plan, and live out your divine calling.",
  },
  {
    icon: Globe,
    title: "Online Counseling",
    ngn: 100000,
    desc: "Safe, confidential virtual sessions via Zoom or Google Meet, wherever you are worldwide.",
  },
];

const values = [
  {
    icon: Heart,
    title: "Christ-Centered Healing",
    desc: "Biblical wisdom woven with compassionate, evidence-informed care.",
  },
  {
    icon: Shield,
    title: "Sacred Confidentiality",
    desc: "A judgment-free sanctuary protected by strict professional ethics.",
  },
  {
    icon: Leaf,
    title: "Growth & Wholeness",
    desc: "Sustainable emotional, spiritual, and relational transformation.",
  },
  {
    icon: Sparkles,
    title: "Restoration & Renewal",
    desc: "No story is beyond hope—new beginnings start with one honest step.",
  },
];

const steps = [
  {
    n: "01",
    title: "Book & Share",
    desc: "Choose your counseling focus and preferred time online in under two minutes.",
  },
  {
    n: "02",
    title: "15-Min Consultation",
    desc: "Connect briefly to align on your story, goals, and the right care rhythm.",
  },
  {
    n: "03",
    title: "Tailored Sessions",
    desc: "Meet privately via Zoom, Google Meet, or phone in a warm, Spirit-led space.",
  },
  {
    n: "04",
    title: "Lasting Renewal",
    desc: "Walk away with practical tools, prayerful clarity, and measurable peace.",
  },
];

const testimonials = [
  {
    quote:
      "We walked in barely speaking to each other and left with tools, grace, and a renewed covenant. Anchored Love saved our home.",
    author: "T. & M. Adeyemi",
    category: "Marriage & Couples",
  },
  {
    quote:
      "After losing my father, I carried silent grief for years. Every session felt deeply safe, unhurried, and anchored in Scripture.",
    author: "Chidinma O.",
    category: "Individual Counseling",
  },
  {
    quote:
      "Premarital counseling gave us honest conversations about finances, boundaries, and faith before our wedding day. Best investment we made.",
    author: "Daniel & Grace K.",
    category: "Premarital Counseling",
  },
];

export default function Home() {
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [paused]);

  const { data: publicSettings } = useQuery<{ usdToNgnRate?: number }>({
    queryKey: ["public", "settings"],
    queryFn: async () => (await api.get("/settings/public")).data,
    staleTime: 60_000,
  });
  const rate = publicSettings?.usdToNgnRate || DEFAULT_RATE;
  const toUsd = (ngn: number) => `$${Math.round(ngn / rate).toLocaleString()}`;
  const activeSlide = HERO_SLIDES[slideIdx];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden hero-glow">
        <div className="container-px mx-auto max-w-7xl pt-14 pb-20 lg:pt-24 lg:pb-28 grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-maroon/20 bg-card/80 backdrop-blur-xs px-4 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-maroon shadow-xs">
              <Heart className="h-3.5 w-3.5 text-ember" /> Faith-Based Clinical Counseling
            </span>

            <h1 className="mt-6 font-display text-5xl sm:text-6xl lg:text-[4.25rem] leading-[1.04] text-balance text-foreground">
              Strengthening hearts,{" "}
              <span className="text-maroon italic">restoring</span>{" "}
              <span className="font-script text-ember text-6xl sm:text-7xl lg:text-8xl font-normal">
                homes
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg text-muted-foreground leading-relaxed">
              Every heart can heal. Every home can be restored. Every story can find hope — when anchored in God's love and guided by certified counseling expertise.
            </p>

            <div className="mt-9 flex flex-wrap gap-3.5">
              <Link
                to="/book"
                className="group inline-flex items-center gap-2 rounded-full bg-maroon px-7 py-3.5 text-primary-foreground font-medium shadow-soft hover:bg-maroon/90 transition"
              >
                Book a Session
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition" />
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-2 rounded-full border border-maroon/25 bg-card/70 px-7 py-3.5 font-medium text-maroon hover:bg-maroon/5 transition"
              >
                Explore Services
              </Link>
            </div>

            <div className="mt-10 pt-8 border-t border-border/60 grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <div className="font-display text-2xl sm:text-3xl text-maroon">500+</div>
                <div className="text-xs text-muted-foreground mt-0.5">Couples & Families</div>
              </div>
              <div>
                <div className="font-display text-2xl sm:text-3xl text-maroon">1,000+</div>
                <div className="text-xs text-muted-foreground mt-0.5">Counseling Hours</div>
              </div>
              <div>
                <div className="font-display text-2xl sm:text-3xl text-maroon">100%</div>
                <div className="text-xs text-muted-foreground mt-0.5">Private & Confidential</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.1 }}
            className="lg:col-span-5 relative"
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="relative aspect-[4/5] rounded-[2.25rem] overflow-hidden shadow-soft border border-white/60 bg-ink/10"
            >
              <AnimatePresence mode="sync">
                <motion.img
                  key={activeSlide.src}
                  src={activeSlide.src}
                  alt={activeSlide.caption}
                  initial={{ opacity: 0, scale: 1.07 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.1, ease: "easeInOut" }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-transparent pointer-events-none" />
              <div className="absolute bottom-7 left-7 right-7 text-cream">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide.caption}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.45 }}
                  >
                    <div className="font-script text-3xl text-ember">
                      {activeSlide.caption}
                    </div>
                    <div className="text-xs uppercase tracking-[0.22em] mt-1 text-cream/85">
                      {activeSlide.sub}
                    </div>
                  </motion.div>
                </AnimatePresence>
                <div className="mt-4 flex items-center gap-1.5">
                  {HERO_SLIDES.map((s, i) => (
                    <button
                      key={s.src}
                      type="button"
                      onClick={() => setSlideIdx(i)}
                      aria-label={`View slide ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === slideIdx
                          ? "w-7 bg-ember"
                          : "w-2 bg-cream/40 hover:bg-cream/70"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>

            <div className="absolute -top-5 -left-5 hidden sm:flex bg-card/95 backdrop-blur-md rounded-2xl shadow-soft p-3.5 items-center gap-3 border border-border/80">
              <img src="/logo.png" alt="" className="h-9 w-auto object-contain" />
              <div className="border-l border-border/60 pl-3">
                <div className="text-[10px] uppercase tracking-wider text-ember font-semibold">
                  Certified Practice
                </div>
                <div className="text-xs font-semibold text-maroon">
                  Marriage & Family Care
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -right-3 hidden sm:flex items-center gap-3 bg-card/95 backdrop-blur-md rounded-2xl shadow-soft px-4 py-3.5 border border-border/80">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-maroon/10 text-maroon">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xl font-display text-maroon leading-none">
                  95<span className="text-ember">%</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Client satisfaction
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="container-px mx-auto max-w-7xl py-24">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <div className="text-xs uppercase tracking-[0.25em] text-ember font-semibold">
              Our Practice Areas
            </div>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl text-foreground text-balance">
              Comprehensive care, grounded in faith
            </h2>
          </div>
          <Link
            to="/services"
            className="text-maroon font-medium inline-flex items-center gap-2 hover:gap-3 transition-all text-sm"
          >
            Compare all services & packages <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.05 }}
              className="group relative rounded-3xl bg-card p-7 border border-border/70 hover:border-maroon/30 card-elevated flex flex-col justify-between"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-maroon/8 text-maroon group-hover:bg-maroon group-hover:text-cream transition-colors mb-5">
                  <s.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-2xl text-foreground">{s.title}</h3>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                  {s.desc}
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-border/60 flex items-center justify-between">
                <div>
                  <span className="text-maroon font-display text-xl font-semibold">
                    {toUsd(s.ngn)}
                  </span>
                  <span className="text-xs text-muted-foreground ml-1">/session</span>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    ≈ ₦{s.ngn.toLocaleString()} / session
                  </div>
                </div>
                <Link
                  to={`/book?service=${encodeURIComponent(s.bookingKey || s.title)}`}
                  className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-maroon font-semibold group-hover:text-ember transition"
                >
                  Book <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-card border-y border-border/60">
        <div className="container-px mx-auto max-w-7xl py-24">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="text-xs uppercase tracking-[0.25em] text-ember font-semibold">
              Your Path Forward
            </div>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl text-balance">
              A gentle, structured path to restoration
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step, idx) => (
              <div
                key={step.n}
                className="relative rounded-3xl bg-cream/70 border border-border/60 p-7"
              >
                <div className="flex items-center justify-between mb-5">
                  <span className="font-display text-3xl text-maroon/25 font-semibold">
                    {step.n}
                  </span>
                  {idx < steps.length - 1 && (
                    <ArrowRight className="hidden lg:block h-4 w-4 text-ember/50" />
                  )}
                </div>
                <h3 className="font-display text-xl text-foreground">{step.title}</h3>
                <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COUNSELOR */}
      <section className="bg-gradient-to-br from-maroon via-[oklch(0.34_0.13_30)] to-[oklch(0.27_0.10_28)] text-cream relative overflow-hidden">
        <div className="absolute -top-40 -right-40 h-[500px] w-[500px] rounded-full bg-ember/15 blur-3xl pointer-events-none" />
        <div className="container-px mx-auto max-w-7xl py-24 grid lg:grid-cols-2 gap-16 items-center relative z-10">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-ember font-semibold">
              Meet Your Lead Counselor
            </div>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl text-cream text-balance">
              Folashade <em className="text-ember not-italic">Bamitale-Laizer</em>
            </h2>
            <p className="mt-3 text-cream/70 text-xs uppercase tracking-[0.18em]">
              Prophetic Intercessor · Certified Marriage & Family Counselor · Grief & Loss Therapist
            </p>
            <p className="mt-7 text-cream/85 leading-relaxed">
              Anchored Love was birthed from a deep calling — to see broken hearts healed and fractured homes restored through the power of Christ's love. Every session combines clinical wisdom with Spirit-led compassion.
            </p>
            <blockquote className="mt-8 border-l-2 border-ember pl-6 font-display text-2xl italic text-cream/95 leading-snug">
              "Healing doesn't happen in isolation — it happens when we bring our pain to God and allow love to rebuild us."
            </blockquote>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 rounded-full bg-cream text-maroon px-6 py-3 text-sm font-medium hover:bg-ember hover:text-cream transition"
              >
                Learn more about us <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/book"
                className="inline-flex items-center gap-2 rounded-full border border-cream/30 px-6 py-3 text-sm font-medium text-cream hover:bg-cream/10 transition"
              >
                <Calendar className="h-4 w-4" /> Schedule consultation
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 aspect-[4/5] rounded-3xl overflow-hidden border border-cream/15 shadow-2xl">
              <img
                src={COUNSELOR_IMG}
                alt="Folashade Bamitale-Laizer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-between gap-4">
              <div className="flex-1 rounded-3xl bg-ember/25 border border-cream/10 backdrop-blur-xs p-5 flex flex-col justify-end">
                <div className="text-3xl font-display">500+</div>
                <div className="text-[11px] uppercase tracking-wider text-cream/80 mt-1">
                  Couples Guided
                </div>
              </div>
              <div className="flex-1 rounded-3xl bg-cream/10 border border-cream/10 backdrop-blur-xs p-5 flex flex-col justify-end">
                <div className="text-3xl font-display">1k+</div>
                <div className="text-[11px] uppercase tracking-wider text-cream/80 mt-1">
                  Sessions Held
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="container-px mx-auto max-w-7xl py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="text-xs uppercase tracking-[0.25em] text-ember font-semibold">
            Voices of Restoration
          </div>
          <h2 className="mt-3 font-display text-4xl sm:text-5xl text-balance">
            Stories of renewed peace
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div
              key={t.author}
              className="rounded-3xl bg-card border border-border/70 p-8 flex flex-col justify-between card-elevated"
            >
              <div>
                <Quote className="h-7 w-7 text-ember/60 mb-5" />
                <p className="text-sm sm:text-base text-foreground/85 leading-relaxed">
                  "{t.quote}"
                </p>
              </div>
              <div className="mt-7 pt-5 border-t border-border/60">
                <div className="font-display text-base text-maroon font-medium">
                  {t.author}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {t.category}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* VALUES + OUTREACH SPOTLIGHT */}
      <section className="container-px mx-auto max-w-7xl pb-24 space-y-16">
        <div>
          <div className="text-center max-w-2xl mx-auto">
            <div className="text-xs uppercase tracking-[0.25em] text-ember font-semibold">
              Core Values
            </div>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl">
              What anchors every session
            </h2>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {values.map((v) => (
              <div
                key={v.title}
                className="rounded-3xl bg-card border border-border/60 p-7 text-center hover:bg-maroon hover:text-cream hover:border-maroon transition-all duration-300 group"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-maroon/8 text-maroon group-hover:bg-cream/15 group-hover:text-ember transition">
                  <v.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-xl">{v.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground group-hover:text-cream/80 transition leading-relaxed">
                  {v.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* COMMUNITY PROJECTS SPOTLIGHT */}
        <div className="rounded-[2.25rem] bg-maroon/5 border border-maroon/15 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-ember font-semibold">
              <HeartHandshake className="h-4 w-4" /> Outreach & Community Causes
            </div>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl text-foreground">
              Sponsor healing beyond the counseling room
            </h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              Explore our active community outreach projects, marriage retreats, and family restoration initiatives — track transparent goals and partner with a cause.
            </p>
          </div>
          <Link
            to="/projects"
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-maroon text-cream px-7 py-3.5 text-sm font-medium hover:bg-maroon/90 transition shadow-soft"
          >
            Explore Projects <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* FINAL CTA */}
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-maroon via-[oklch(0.42_0.15_34)] to-ember p-12 lg:p-20 text-center text-cream shadow-soft">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_20%_30%,white,transparent_45%)] pointer-events-none" />
          <div className="relative">
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl text-balance">
              Ready to start your healing journey?
            </h2>
            <p className="mt-5 max-w-xl mx-auto text-cream/90 leading-relaxed">
              Take the first step toward restoration and growth with compassion, faith, and certified counseling care.
            </p>
            <div className="mt-9 flex flex-wrap gap-4 justify-center">
              <Link
                to="/book"
                className="rounded-full bg-cream text-maroon px-8 py-3.5 font-medium hover:bg-ink hover:text-cream transition shadow-soft"
              >
                Book your session
              </Link>
              <Link
                to="/contact"
                className="rounded-full border border-cream/60 px-8 py-3.5 font-medium hover:bg-cream/10 transition"
              >
                Get in touch
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
