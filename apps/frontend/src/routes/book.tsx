import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { usePaystackPayment } from "react-paystack";
import { Check, Clock, Loader2, Sparkles } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { api } from "@/lib/api";
import { toast } from "sonner";
import {
  BankTransferModal,
  FALLBACK_BANK_DETAILS,
  type BankDetails,
} from "@/components/site/BankTransferModal";
import { findServiceByBookingKey } from "@/lib/services-catalog";


const DEFAULT_EXCHANGE_RATE = 1500;

const servicePricesNgn: Record<string, number> = {
  "Individual Counseling": 100000,
  "Individual Counseling (6-session package)": 540000,
  "Individual Counseling (12-session healing journey)": 1000000,
  "Premarital Counseling": 120000,
  "Premarital Counseling (4-session package)": 440000,
  "Premarital Counseling (8-session package)": 840000,
  "Newlywed Marriage Foundation Counseling": 130000,
  "Newlywed Marriage Foundation (4-session package)": 480000,
  "Newlywed Marriage Foundation (8-session package)": 920000,
  "Marriage & Couples Counseling": 150000,
  "Marriage & Couples (6-session package)": 825000,
  "Marriage & Couples (12-session Relationship Renewal)": 1500000,
  "Family Life Counseling": 200000,
  "Family Life (6-session package)": 1100000,
  "Family Life (12-session Family Harmony)": 2000000,
  "Faith & Life Counseling": 100000,
  "Faith & Life Coaching": 100000,
  "Online Counseling": 100000,
};

const bookSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(5, "Phone is required"),
  location: z.string().min(2, "Location is required"),
  service: z.string().min(1, "Service is required").refine(val => val !== "Select a service", "Please select a valid service"),
  sessionType: z.string().min(1, "Session type is required"),
  date: z.string().optional(),
  time: z.string().optional(),
  needs: z.string().optional(),
});
type BookFormValues = z.infer<typeof bookSchema>;

export default function Book() {
  const [sent, setSent] = useState(false);
  const [sentViaBankTransfer, setSentViaBankTransfer] = useState(false);
  const [pendingBookingData, setPendingBookingData] =
    useState<BookFormValues | null>(null);
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const [searchParams] = useSearchParams();
  const initialServiceParam = searchParams.get("service") || "";
  const matchedInitialService =
    initialServiceParam && servicePricesNgn[initialServiceParam]
      ? initialServiceParam
      : "";

  const { data: publicSettings } = useQuery<{
    paymentMode: "bank_transfer" | "paystack";
    bankDetails: BankDetails;
    paystackPublicKey: string;
    usdToNgnRate: number;
    paystackConfigured: boolean;
  }>({
    queryKey: ["public", "settings"],
    queryFn: async () => (await api.get("/settings/public")).data,
    staleTime: 60_000,
  });

  const paymentMode = publicSettings?.paymentMode || "bank_transfer";
  const bankDetails = publicSettings?.bankDetails || FALLBACK_BANK_DETAILS;
  const exchangeRate = publicSettings?.usdToNgnRate || DEFAULT_EXCHANGE_RATE;
  const activePaystackPublicKey =
    publicSettings?.paystackPublicKey ||
    import.meta.env.VITE_PAYSTACK_PUBLIC_KEY ||
    "";

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<BookFormValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: {
      service: matchedInitialService,
      sessionType: "Online (Zoom/Google Meet)"
    }
  });

  useEffect(() => {
    if (matchedInitialService) {
      setValue("service", matchedInitialService, { shouldValidate: true });
    }
  }, [matchedInitialService, setValue]);

  const selectedServiceName = watch("service");
  const selectedCatalogMatch = findServiceByBookingKey(selectedServiceName);
  const selectedEmail = watch("email");
  const selectedName = watch("name");
  const selectedPhone = watch("phone");
  const selectedLocation = watch("location");
  const selectedSessionType = watch("sessionType");
  const selectedDate = watch("date");
  const selectedTime = watch("time");
  const selectedNeeds = watch("needs");

  const selectedNgn = servicePricesNgn[selectedServiceName as string];
  const amountInNgn = selectedNgn ?? 100000;
  const formatUsd = (ngn: number) => `$${Math.round(ngn / exchangeRate).toLocaleString()}`;
  const displayPrice = selectedNgn ? formatUsd(selectedNgn) : "";
  const amountInKobo = Math.round(amountInNgn * 100);

  const config = {
    reference: `book_${Date.now()}`,
    email: selectedEmail || "guest@example.com",
    amount: amountInKobo,
    currency: "NGN",
    publicKey: activePaystackPublicKey,
    metadata: {
      flow: "booking",
      clientName: selectedName || "Guest",
      phone: selectedPhone || "",
      location: selectedLocation || "",
      service: selectedServiceName || "",
      sessionType: selectedSessionType || "Online (Zoom/Google Meet)",
      preferredDate: selectedDate || "",
      preferredTime: selectedTime || "",
      needs: selectedNeeds || "",
      custom_fields: [
        { display_name: "Name", variable_name: "name", value: selectedName || "Guest" },
        { display_name: "Service", variable_name: "service", value: selectedServiceName || "Unknown" }
      ]
    }
  };

  const initializePayment = usePaystackPayment(config);

  const onSubmit = async (data: BookFormValues) => {
    // Capture booking intent immediately (status: "no_payment") so we can follow up if they drop off
    const { date, time, ...rest } = data;
    void api
      .post("/crm/bookings/intent", {
        ...rest,
        preferredDate: date || undefined,
        preferredTime: time || undefined,
      })
      .catch(() => {
        // non-blocking lead capture
      });

    if (paymentMode === "bank_transfer") {
      setPendingBookingData(data);
      return;
    }

    if (!activePaystackPublicKey) {
      toast.error(
        "Online payments are not configured yet. Please contact us directly to schedule your session.",
      );
      return;
    }

    initializePayment({
      onSuccess: async (reference: any) => {
        try {
          const { date, time, ...rest } = data;
          await api.post("/crm/clients", {
            ...rest,
            preferredDate: date || undefined,
            preferredTime: time || undefined,
            paymentMethod: "paystack",
            paystackReference: reference.reference,
            amountPaid: amountInNgn,
          });
          setSentViaBankTransfer(false);
          setSent(true);
          toast.success("Payment successful! Your session is booked.");
        } catch (error) {
          toast.error("Payment received, but failed to save booking. Please contact support.");
        }
      },
      onClose: () => toast.info("Payment modal closed")
    });
  };

  const handleConfirmBankTransfer = async (transferNote: string) => {
    if (!pendingBookingData) return;
    setSubmittingTransfer(true);
    try {
      const { date, time, ...rest } = pendingBookingData;
      await api.post("/crm/clients", {
        ...rest,
        preferredDate: date || undefined,
        preferredTime: time || undefined,
        paymentMethod: "bank_transfer",
        transferNote: transferNote || undefined,
        amountPaid: amountInNgn,
      });
      setPendingBookingData(null);
      setSentViaBankTransfer(true);
      setSent(true);
      toast.success("Transfer submitted! We will verify and confirm your session shortly.");
    } catch {
      toast.error("Could not submit booking. Please try again.");
    } finally {
      setSubmittingTransfer(false);
    }
  };
  return (
    <>
      <section className="hero-glow border-b border-border/50">
        <div className="container-px mx-auto max-w-7xl pt-20 pb-14 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-maroon/20 bg-card/80 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-maroon">
            Book a Session
          </div>
          <h1 className="mt-5 font-display text-5xl sm:text-6xl text-balance">Take the first <em className="text-maroon">step</em></h1>
          <p className="mt-5 max-w-xl mx-auto text-muted-foreground text-lg">Schedule your confidential counseling session. We'll talk through your needs and find the right path forward.</p>
        </div>
      </section>

      <section className="container-px mx-auto max-w-7xl pt-14 pb-24 grid lg:grid-cols-5 gap-10">
        {sent ? (
          <div className="lg:col-span-3 rounded-3xl bg-maroon/5 border border-maroon/20 p-12 text-center flex flex-col items-center justify-center">
            <div className="h-16 w-16 rounded-full bg-maroon text-cream flex items-center justify-center text-2xl mb-6"><Check className="h-8 w-8" /></div>
            <h2 className="font-display text-4xl text-maroon">Thank You!</h2>
            <p className="mt-4 text-foreground/80 text-lg max-w-md">
              {sentViaBankTransfer
                ? "Your booking and bank transfer notice have been received. Our team will verify your transfer and confirm your session shortly."
                : "Your payment was successful and your session is confirmed. We will reach out to you shortly."}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="lg:col-span-3 rounded-3xl bg-card border border-border/60 p-8 lg:p-10">
          <h2 className="font-display text-3xl">Schedule your consultation</h2>
          <p className="text-sm text-muted-foreground mt-2">Fields marked * are required.</p>

          {selectedCatalogMatch && (
            <div className="mt-6 rounded-2xl bg-maroon/[0.04] border border-maroon/20 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-maroon">
                    <Sparkles className="h-3.5 w-3.5 text-ember" />
                    Selected Service
                  </div>
                  <h3 className="font-display text-2xl text-foreground mt-1">
                    {selectedCatalogMatch.service.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {selectedCatalogMatch.service.description}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display text-2xl font-semibold text-maroon">
                    {formatUsd(amountInNgn)}
                  </div>
                  <div className="text-xs font-mono text-muted-foreground">
                    ₦{amountInNgn.toLocaleString()}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock className="h-3 w-3 text-ember" />
                    {selectedCatalogMatch.service.duration}
                  </div>
                </div>
              </div>

              {selectedCatalogMatch.service.packages.length > 1 && (
                <div className="pt-3 border-t border-maroon/10">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                    Choose Package
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {selectedCatalogMatch.service.packages.map((pkg) => {
                      const active = selectedServiceName === pkg.bookingKey;
                      return (
                        <button
                          key={pkg.bookingKey}
                          type="button"
                          onClick={() =>
                            setValue("service", pkg.bookingKey, {
                              shouldValidate: true,
                            })
                          }
                          className={`text-left rounded-xl border px-3 py-2 text-xs transition ${
                            active
                              ? "bg-maroon text-cream border-maroon shadow-xs"
                              : "bg-card border-border/70 text-foreground hover:border-maroon/40"
                          }`}
                        >
                          <div className="font-semibold">{pkg.label}</div>
                          <div
                            className={`text-[11px] mt-0.5 ${
                              active ? "text-cream/85" : "text-muted-foreground"
                            }`}
                          >
                            {formatUsd(pkg.priceNgn)} (₦{pkg.priceNgn.toLocaleString()})
                            {pkg.savings ? ` · ${pkg.savings}` : ""}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-maroon/10 grid sm:grid-cols-2 gap-1.5">
                {selectedCatalogMatch.service.benefits.slice(0, 4).map((b) => (
                  <div
                    key={b}
                    className="flex items-center gap-1.5 text-xs text-foreground/80"
                  >
                    <Check className="h-3.5 w-3.5 text-ember shrink-0" />
                    <span>{b}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 grid sm:grid-cols-2 gap-5">
            <F label="Full name *" register={register("name")} error={errors.name?.message} />
            <F label="Email *" type="email" register={register("email")} error={errors.email?.message} />
            <F label="Phone *" register={register("phone")} error={errors.phone?.message} placeholder="+234…" />
            <F label="Location / Country *" register={register("location")} error={errors.location?.message} placeholder="e.g., Lagos, Nigeria" />
            <F label="Service Type *" as="select" register={register("service")} error={errors.service?.message}>
              <option value="">Select a service</option>
              <optgroup label="Individual Counseling">
                <option value="Individual Counseling">1 Session ({formatUsd(100000)} · ₦100,000)</option>
                <option value="Individual Counseling (6-session package)">6-Session Package ({formatUsd(540000)} · ₦540,000)</option>
                <option value="Individual Counseling (12-session healing journey)">12-Session Journey ({formatUsd(1000000)} · ₦1,000,000)</option>
              </optgroup>
              <optgroup label="Premarital Counseling">
                <option value="Premarital Counseling">1 Session ({formatUsd(120000)} · ₦120,000)</option>
                <option value="Premarital Counseling (4-session package)">4-Session Package ({formatUsd(440000)} · ₦440,000)</option>
                <option value="Premarital Counseling (8-session package)">8-Session Package ({formatUsd(840000)} · ₦840,000)</option>
              </optgroup>
              <optgroup label="Newlywed Marriage Foundation">
                <option value="Newlywed Marriage Foundation Counseling">1 Session ({formatUsd(130000)} · ₦130,000)</option>
                <option value="Newlywed Marriage Foundation (4-session package)">4-Session Package ({formatUsd(480000)} · ₦480,000)</option>
                <option value="Newlywed Marriage Foundation (8-session package)">8-Session Package ({formatUsd(920000)} · ₦920,000)</option>
              </optgroup>
              <optgroup label="Marriage & Couples">
                <option value="Marriage & Couples Counseling">1 Session ({formatUsd(150000)} · ₦150,000)</option>
                <option value="Marriage & Couples (6-session package)">6-Session Package ({formatUsd(825000)} · ₦825,000)</option>
                <option value="Marriage & Couples (12-session Relationship Renewal)">12-Session Renewal ({formatUsd(1500000)} · ₦1,500,000)</option>
              </optgroup>
              <optgroup label="Family Life">
                <option value="Family Life Counseling">1 Session ({formatUsd(200000)} · ₦200,000)</option>
                <option value="Family Life (6-session package)">6-Session Package ({formatUsd(1100000)} · ₦1,100,000)</option>
                <option value="Family Life (12-session Family Harmony)">12-Session Harmony ({formatUsd(2000000)} · ₦2,000,000)</option>
              </optgroup>
              <optgroup label="Other">
                <option value="Faith & Life Counseling">Faith & Life Counseling ({formatUsd(100000)} · ₦100,000)</option>
                <option value="Online Counseling">Online Counseling ({formatUsd(100000)} · ₦100,000)</option>
              </optgroup>
            </F>
            <F label="Session Type *" as="select" register={register("sessionType")} error={errors.sessionType?.message}>
              <option value="Online (Zoom/Google Meet)">Online (Zoom/Google Meet)</option>
              <option value="Phone Call">Phone Call</option>
            </F>
            <F label="Preferred Date" type="date" register={register("date")} />
            <F label="Preferred Time" type="time" register={register("time")} />
            <div className="sm:col-span-2">
              <F label="Tell us about your needs" as="textarea" register={register("needs")} placeholder="What brings you to counseling? What would you like to work on?" />
            </div>
          </div>

          <button disabled={isSubmitting || sent} className="mt-7 flex items-center justify-center gap-2 rounded-full bg-maroon text-primary-foreground px-7 py-3.5 font-medium hover:bg-maroon/90 w-full sm:w-auto disabled:opacity-70">
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {sent
              ? "Request received ✓ — we'll be in touch"
              : `Continue to consultation ${displayPrice ? `(${displayPrice} · ₦${amountInNgn.toLocaleString()})` : ""}`}
          </button>
          </form>
        )}

        <aside className="lg:col-span-2 space-y-5">
          {[
            { n: 1, t: "15-Minute Consultation", d: "Initial call to discuss your needs and goals." },
            { n: 2, t: "Welcome Package", d: "Pre-counseling forms sent after consultation." },
            { n: 3, t: "E-Signature Portal", d: "Securely sign and submit forms online." },
            { n: 4, t: "Your First Session", d: "Scheduled at a time that works for you." },
          ].map(s => (
            <div key={s.n} className="rounded-3xl bg-card border border-border/60 p-6 flex gap-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-maroon text-cream font-display text-xl">{s.n}</div>
              <div>
                <h3 className="font-display text-lg">{s.t}</h3>
                <p className="text-sm text-muted-foreground mt-1">{s.d}</p>
              </div>
            </div>
          ))}
          <div className="rounded-3xl bg-maroon text-cream p-6">
            <h3 className="font-display text-xl">What's included</h3>
            <ul className="mt-3 space-y-2 text-sm text-cream/85">
              {["Confidential, faith-based approach", "Flexible scheduling", "Virtual via Zoom or Google Meet", "Welcome package & secure forms"].map(i => (
                <li key={i} className="flex gap-2"><Check className="h-4 w-4 text-ember shrink-0" />{i}</li>
              ))}
            </ul>
          </div>
        </aside>
      </section>

      <BankTransferModal
        open={pendingBookingData !== null}
        title="Complete Payment via Transfer"
        subtitle={pendingBookingData?.service}
        amountNgn={amountInNgn}
        bankDetails={bankDetails}
        submitting={submittingTransfer}
        onClose={() => setPendingBookingData(null)}
        onConfirm={handleConfirmBankTransfer}
      />
    </>
  );
}

function F({ label, type = "text", placeholder, as, children, register, error }: any) {
  const cls = `mt-2 w-full rounded-xl border ${error ? 'border-red-500 focus:border-red-500' : 'border-input focus:border-maroon'} bg-cream px-4 py-3 text-sm focus:outline-none transition`;
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground font-medium">{label}</span>
      {as === "textarea" ? (
        <textarea {...register} rows={5} placeholder={placeholder} className={cls} />
      ) : as === "select" ? (
        <select {...register} className={cls}>{children}</select>
      ) : (
        <input {...register} type={type} placeholder={placeholder} className={cls} />
      )}
      {error && <span className="text-xs text-red-500 mt-1 block">{error}</span>}
    </label>
  );
}
