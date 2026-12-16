import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Check,
  Heart,
  Leaf,
  Shield,
  Sparkles,
} from "lucide-react";

const COUNSELOR_PORTRAIT = "/love w.jpeg";

const specializations = [
  "Marriage & Relationship Counseling",
  "Grief & Loss Therapy",
  "Family Life Counseling",
  "Trauma & Anxiety Support",
  "Premarital Counseling",
  "Spiritual Growth Coaching",
];

const credentials = [
  "Certified Marriage & Family Life Counselor",
  "Certified Grief & Loss Therapist",
  "Prophetic Intercessor & Faith Mentor",
];

const values = [
  {
    icon: Heart,
    t: "Christ-Centered Healing",
    d: "Faith is at the foundation of everything we do, paired with sound counseling practice.",
  },
  {
    icon: Shield,
    t: "Compassion & Confidentiality",
    d: "Your trust is sacred. Every conversation happens in a safe, judgment-free sanctuary.",
  },
  {
    icon: Leaf,
    t: "Growth & Wholeness",
    d: "Guiding sustainable healing emotionally, spiritually, and relationally.",
  },
  {
    icon: Sparkles,
    t: "Restoration & Renewal",
    d: "Every story can find hope. New beginnings are possible when love anchors the home.",
  },
];

export default function About() {
  return (
    <>
      <section className="hero-glow border-b border-border/50">
        <div className="container-px mx-auto max-w-7xl pt-20 pb-16 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-maroon/20 bg-card/80 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-maroon">
            About Anchored Love
          </div>
          <h1 className="mt-5 font-display text-5xl sm:text-6xl text-balance">
            Our calling, our <em className="text-maroon">mission</em>
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-muted-foreground text-lg leading-relaxed">
            A registered faith-based counseling practice devoted to healing broken hearts and restoring covenant homes.
          </p>
        </div>
      </section>

      <section className="container-px mx-auto max-w-6xl py-20 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-ember font-semibold">
            Our Beginning
          </div>
          <h2 className="mt-3 font-display text-4xl">Born from a deep calling</h2>
          <p className="mt-5 text-foreground/80 leading-relaxed">
            Anchored Love was birthed from a deep calling — to see broken hearts healed and fractured homes restored through the power of Christ's love.
          </p>
          <p className="mt-4 text-foreground/80 leading-relaxed">
            What began as a personal passion has grown into a registered faith-based counseling firm dedicated to transforming lives through professional clinical expertise combined with genuine spiritual depth.
          </p>
        </div>

        <div className="relative rounded-[2.25rem] bg-maroon text-cream p-10 shadow-soft overflow-hidden">
          <div className="absolute -right-16 -bottom-16 h-56 w-56 rounded-full bg-ember/25 blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-cream/10 text-ember">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="mt-4 text-xs uppercase tracking-[0.22em] text-ember font-semibold">
              Our Vision
            </div>
            <blockquote className="mt-4 font-display text-2xl leading-snug text-cream/95 italic">
              "A world where broken hearts find healing, fractured homes find restoration, and every person experiences the transformative power of Christ-centered love."
            </blockquote>
          </div>
        </div>
      </section>

      {/* COUNSELOR */}
      <section className="bg-card border-y border-border/60">
        <div className="container-px mx-auto max-w-6xl py-20 grid lg:grid-cols-5 gap-12 items-start">
          <div className="lg:col-span-2">
            <div className="relative">
              <div className="aspect-[4/5] rounded-[2rem] overflow-hidden shadow-soft border border-border/60">
                <img
                  src={COUNSELOR_PORTRAIT}
                  alt="Folashade Bamitale-Laizer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-4 rounded-2xl bg-cream border border-border/70 p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-maroon/10 text-maroon">
                  <Award className="h-5 w-5" />
                </div>
                <div className="text-xs">
                  <div className="font-semibold text-foreground">
                    Lead Counselor & Founder
                  </div>
                  <div className="text-muted-foreground">
                    Anchored Love Counseling
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="text-xs uppercase tracking-[0.25em] text-ember font-semibold">
              Meet Your Counselor
            </div>
            <h2 className="mt-3 font-display text-4xl">
              Folashade Bamitale-Laizer
            </h2>
            <p className="text-xs text-muted-foreground uppercase tracking-[0.16em] mt-2">
              Prophetic Intercessor · Certified Marriage & Family Life Counselor · Certified Grief & Loss Therapist
            </p>
            <p className="mt-6 text-foreground/80 leading-relaxed">
              With a unique blend of spiritual depth and professional expertise, Folashade brings Holy Spirit-led, compassionate, and transformational guidance to every session. Her approach integrates biblical wisdom with evidence-informed counseling techniques.
            </p>
            <blockquote className="mt-6 border-l-2 border-ember pl-5 italic font-display text-xl text-foreground/90">
              "Healing doesn't happen in isolation — it happens when we bring our pain to God and allow love to rebuild us."
            </blockquote>

            <div className="mt-8 grid sm:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-cream/70 border border-border/60 p-5">
                <h4 className="font-display text-lg text-maroon">
                  Specializations
                </h4>
                <ul className="mt-3 space-y-2 text-sm">
                  {specializations.map((s) => (
                    <li key={s} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-ember mt-0.5 shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-cream/70 border border-border/60 p-5">
                <h4 className="font-display text-lg text-maroon">
                  Credentials
                </h4>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {credentials.map((c) => (
                    <li key={c} className="flex items-start gap-2">
                      <Award className="h-4 w-4 text-maroon mt-0.5 shrink-0" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VALUES */}
      <section className="container-px mx-auto max-w-7xl py-20">
        <div className="text-center max-w-xl mx-auto">
          <div className="text-xs uppercase tracking-[0.22em] text-ember font-semibold">
            Foundation
          </div>
          <h2 className="mt-2 font-display text-4xl">Our Core Values</h2>
        </div>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {values.map((v) => (
            <div
              key={v.t}
              className="rounded-3xl bg-card border border-border/70 p-7 card-elevated"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-maroon/10 text-maroon">
                <v.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl">{v.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                {v.d}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-px mx-auto max-w-4xl pb-24 text-center">
        <div className="rounded-[2.25rem] bg-maroon/5 border border-maroon/15 p-10 sm:p-14">
          <h2 className="font-display text-4xl">
            Ready to begin your healing journey?
          </h2>
          <p className="mt-3 text-muted-foreground max-w-lg mx-auto">
            Schedule a confidential session or reach out with any questions before you start.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/book"
              className="inline-flex items-center gap-2 rounded-full bg-maroon text-primary-foreground px-8 py-3.5 font-medium hover:bg-maroon/90 transition shadow-soft"
            >
              Book your session today <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center rounded-full border border-maroon/25 bg-card px-7 py-3.5 font-medium text-maroon hover:bg-maroon/5 transition"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
