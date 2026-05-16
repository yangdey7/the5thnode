import {
  BadgeCheck,
  BrainCircuit,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

const floatingCards = [
  {
    label: "Credential Verified",
    icon: BadgeCheck,
  },
  {
    label: "AI Match Found",
    icon: BrainCircuit,
  },
  {
    label: "Secure Identity",
    icon: ShieldCheck,
  },
  {
    label: "Privacy Protected",
    icon: LockKeyhole,
  },
];

export function LoginVisual() {
  return (
    <div className="drukcred-hero relative flex min-h-[520px] overflow-hidden px-6 py-8 text-white sm:px-10 lg:min-h-screen lg:px-12">
      <div className="absolute inset-x-0 bottom-0 h-56 bg-brand-gold/10 [clip-path:polygon(0_74%,18%_56%,34%_70%,52%_48%,72%_66%,100%_44%,100%_100%,0_100%)]" />
      <div className="hero-float absolute left-8 top-10 h-28 w-28 rounded-full border border-brand-gold/30 bg-brand-gold/10" />
      <div className="hero-float-delayed absolute bottom-20 right-10 h-44 w-44 rounded-full border border-brand-gold/30 bg-brand-gold/10" />

      <div className="relative z-10 flex w-full flex-col justify-center gap-8">
        <div className="inline-flex w-fit items-center rounded-full border border-brand-gold/40 bg-brand-gold/10 px-3 py-1 text-[13px] font-semibold text-brand-gold">
          Government-grade credential trust layer
        </div>

        <div className="max-w-xl rounded-3xl border border-brand-gold/20 bg-white/95 p-6 text-primary shadow-2xl shadow-brand-gold/10 sm:p-8">
          <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gold text-primary shadow-sm">
            <ShieldCheck className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Verified skills. Private by design.
          </h1>
          <p className="mt-5 max-w-lg text-[15px] leading-7 text-slate-600">
            DrukCred gives Bhutanese candidates, institutions, and employers a
            trusted foundation for digital credentials and consent-based
            recruitment.
          </p>
        </div>

        <div className="grid gap-3 text-[13px] text-slate-900 sm:grid-cols-2">
          {floatingCards.map((card, index) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className={`flex items-center rounded-2xl border border-brand-gold/20 bg-white px-4 py-3 font-semibold shadow-xl shadow-brand-gold/10 ${
                  index % 2 === 0 ? "hero-float" : "hero-float-delayed"
                }`}
              >
                <Icon
                  className="mr-2 h-4 w-4 text-brand-gold"
                  aria-hidden="true"
                />
                {card.label}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
