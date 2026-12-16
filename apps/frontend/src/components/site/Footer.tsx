import { Link } from "react-router-dom";
import { Instagram, Mail, Phone, ArrowRight, Loader2, Home } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { api } from "@/lib/api";
import { toast } from "sonner";

const newsletterSchema = z.object({
  email: z.string().email("Please enter a valid email"),
});
type NewsletterFormValues = z.infer<typeof newsletterSchema>;

export function Footer() {
  const [subscribed, setSubscribed] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<NewsletterFormValues>({
    resolver: zodResolver(newsletterSchema),
  });

  const onSubmit = async (data: NewsletterFormValues) => {
    try {
      await api.post("/crm/subscribe", data);
      setSubscribed(true);
      toast.success("Welcome! You've been added to our newsletter.");
    } catch (error) {
      toast.error("Failed to subscribe. Please try again.");
    }
  };

  return (
    <footer className="mt-32 relative overflow-hidden bg-ink text-cream/85">
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-maroon to-transparent opacity-50" />
      <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/3 w-[800px] h-[800px] bg-maroon rounded-full blur-[120px] opacity-10 pointer-events-none" />
      
      <div className="container-px mx-auto max-w-7xl py-20 grid gap-12 md:grid-cols-12 relative z-10">
        
        {/* Brand & Newsletter */}
        <div className="md:col-span-5 lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="bg-cream rounded-2xl p-4 inline-flex shadow-soft">
              <img src="/logo.png" alt="Anchored Love" className="h-10 w-auto object-contain" />
            </div>
            <p className="mt-6 text-sm leading-relaxed text-cream/70 max-w-sm">
              Strengthening hearts, restoring homes through faith-based counseling and Christ-centered guidance.
            </p>
          </div>

          <div className="mt-10 p-6 rounded-3xl glass bg-cream/5 border-cream/10">
            <h4 className="font-display text-lg text-cream mb-2">Join our Newsletter</h4>
            <p className="text-xs text-cream/60 mb-4 leading-relaxed">Resources for healing and inspiration sent directly to your inbox.</p>
            
            {subscribed ? (
              <div className="bg-maroon/20 text-cream px-4 py-3 rounded-xl text-sm font-medium border border-maroon/30 text-center">
                Thanks for subscribing! ✨
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="relative">
                <input 
                  {...register("email")}
                  placeholder="your@email.com" 
                  className={`w-full bg-cream/10 border ${errors.email ? 'border-red-400' : 'border-cream/20'} rounded-xl py-3 pl-4 pr-12 text-sm text-cream placeholder:text-cream/40 focus:outline-none focus:border-ember transition`}
                />
                <button 
                  disabled={isSubmitting}
                  className="absolute right-1.5 top-1.5 bottom-1.5 aspect-square bg-maroon rounded-lg flex items-center justify-center text-cream hover:bg-ember transition disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                </button>
                {errors.email && <span className="absolute -bottom-5 left-1 text-[10px] text-red-400">{errors.email.message}</span>}
              </form>
            )}
          </div>
        </div>

        <div className="md:col-span-7 lg:col-span-7 lg:col-start-6 grid grid-cols-2 gap-12 sm:grid-cols-3">
          <div>
            <h4 className="font-display text-cream text-lg mb-6">Explore</h4>
            <ul className="space-y-3 text-sm">
              {[
                { to: "/", l: "Home" },
                { to: "/services", l: "Services" },
                { to: "/projects", l: "Projects" },
                { to: "/our-story", l: "Our Story" },
                { to: "/about", l: "About" },
                { to: "/contact", l: "Contact" },
              ].map((i) => (
                <li key={i.to}><Link to={i.to} className="text-cream/60 hover:text-cream transition relative after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-ember after:transition-all hover:after:w-full inline-block pb-0.5">{i.l}</Link></li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 sm:col-span-2">
            <h4 className="font-display text-cream text-lg mb-6">Connect</h4>
            <ul className="space-y-4 text-sm text-cream/60">
              <li className="flex items-start gap-3 group">
                <div className="bg-maroon/20 p-2 rounded-lg group-hover:bg-maroon/40 transition"><Phone className="h-4 w-4 text-ember" /></div>
                <div className="pt-1">
                  <span className="block text-cream group-hover:text-ember transition">+234 904 098 7432</span>
                  <span className="block text-xs mt-1 opacity-70">Mon – Fri · 9 AM – 5 PM WAT</span>
                </div>
              </li>
              <li className="flex items-start gap-3 group">
                <div className="bg-maroon/20 p-2 rounded-lg group-hover:bg-maroon/40 transition"><Mail className="h-4 w-4 text-ember" /></div>
                <div className="pt-1">
                  <a href="mailto:anchoredlovecounsel@gmail.com" className="text-cream group-hover:text-ember transition block truncate">anchoredlovecounsel@gmail.com</a>
                  <span className="block text-xs mt-1 opacity-70">We reply within 24 hours</span>
                </div>
              </li>
              <li className="flex items-start gap-3 group">
                <div className="bg-maroon/20 p-2 rounded-lg group-hover:bg-maroon/40 transition"><Instagram className="h-4 w-4 text-ember" /></div>
                <div className="pt-1">
                  <a href="https://www.instagram.com/anchoredlovecounsel/" target="_blank" rel="noreferrer" className="text-cream group-hover:text-ember transition">@anchoredlovecounsel</a>
                  <span className="block text-xs mt-1 opacity-70">Daily inspiration & updates</span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
      
      <div className="border-t border-cream/10 relative z-10">
        <div className="container-px mx-auto max-w-7xl py-6 text-xs text-cream/40 flex flex-col sm:flex-row justify-between items-center gap-4">
          <span className="flex items-center gap-2">
            <img src="/logo.png" alt="" className="h-4 w-auto opacity-50 grayscale" />
            © {new Date().getFullYear()} Anchored Love. All rights reserved.
          </span>
          <div className="flex items-center gap-4">
            <span className="tracking-widest uppercase opacity-70">Strengthening Hearts · Restoring Homes</span>
            <Link
              to="/admin"
              title="Admin CRM"
              aria-label="Admin CRM"
              className="p-2 rounded-lg text-cream/40 hover:text-cream hover:bg-cream/10 transition"
            >
              <Home className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
