import { CheckCircle2, LockKeyhole, ShieldCheck } from "lucide-react";
import Image from "next/image";

const trustSignals = [
  {
    label: "Verified credential records",
    icon: CheckCircle2,
  },
  {
    label: "Consent-based profile access",
    icon: LockKeyhole,
  },
  {
    label: "Bhutan NDI identity checks",
    icon: ShieldCheck,
  },
];

export function LoginVisual() {
  return (
    <div className="relative flex min-h-[520px] overflow-hidden bg-primary px-6 py-8 text-white sm:px-10 lg:min-h-screen lg:px-12">
      <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(94,216,163,0.18)_0%,rgba(17,24,39,0)_42%),linear-gradient(180deg,#111827_0%,#182535_100%)]" />
      <div className="absolute inset-y-0 right-0 w-px bg-white/10" />

      <div className="relative z-10 flex w-full flex-col justify-center gap-10">
        <div className="max-w-xl">
          <Image
            src="/drukcred-logo.svg"
            alt="DrukCred"
            width={96}
            height={96}
            priority
            className="h-24 w-24 rounded-full shadow-2xl shadow-black/20"
          />
          <p className="mt-8 inline-flex rounded-full border border-brand-gold/40 px-3 py-1 text-[13px] font-semibold text-brand-gold">
            Digital credential trust layer
          </p>
          <h1 className="mt-6 max-w-lg text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Trusted credentials for education and hiring.
          </h1>
          <p className="mt-5 max-w-lg text-[15px] leading-7 text-white/75">
            DrukCred helps candidates, institutions, employers, and
            administrators verify records, manage consent, and review credential
            status from one secure workspace.
          </p>
        </div>

        <div className="grid max-w-xl gap-3 text-[13px] sm:grid-cols-3">
          {trustSignals.map((signal) => {
            const Icon = signal.icon;

            return (
              <div
                key={signal.label}
                className="flex min-h-24 flex-col justify-between rounded-lg border border-white/12 bg-white/[0.06] p-4"
              >
                <Icon className="h-5 w-5 text-brand-gold" aria-hidden="true" />
                <p className="mt-4 font-semibold leading-5 text-white">
                  {signal.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
