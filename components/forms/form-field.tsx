import { cn } from "@/lib/utils";

type Props = {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
};

export function FormField({ label, error, className, children }: Props) {
  return (
    <label className={cn("block space-y-2", className)}>
      <span className="text-sm font-medium text-ink">{label}</span>
      {children}
      {error ? <span className="text-xs text-danger">{error}</span> : null}
    </label>
  );
}
