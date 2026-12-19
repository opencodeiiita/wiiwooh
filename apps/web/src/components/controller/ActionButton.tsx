import type { ButtonHTMLAttributes } from "react";

export default function ActionButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`min-h-14 min-w-12 rounded-xl bg-accent px-6 text-base font-bold uppercase tracking-wide text-bg shadow-lg transition active:translate-y-0.5 disabled:bg-pill disabled:text-muted disabled:shadow-none ${className}`}
      {...props}
    />
  );
}
