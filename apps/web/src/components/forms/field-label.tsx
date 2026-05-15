type FieldLabelProps = {
  label: string;
  hint?: string;
  children: React.ReactNode;
};

export function FieldLabel({ label, hint, children }: FieldLabelProps) {
  return (
    <label className="grid gap-2">
      <span className="text-[13px] font-medium text-slate-700">{label}</span>
      {children}
      {hint ? <span className="text-[12px] leading-5 text-slate-500">{hint}</span> : null}
    </label>
  );
}

