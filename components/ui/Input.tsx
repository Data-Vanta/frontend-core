"use client";
import { useId } from "react";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export function Input({ label, error, className, ...rest }: Props) {
  const id = useId();

  return (
    <div style={{ display: "grid", gap: 6 }}>
      <label
        htmlFor={id}
        style={{ fontSize: 14, color: "var(--text-secondary)" }}
      >
        {label}
      </label>
      <input
        id={id}
        className={className}
        style={{
          height: 44,
          padding: "0 16px",
          borderRadius: 12,
          border: "1px solid var(--border-primary)",
          background: "var(--bg-tertiary)",
          color: "var(--text-primary)",
          fontSize: 14,
          outline: "none",
          transition: "border-color 0.2s ease",
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = "var(--accent)";
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = "var(--border-primary)";
        }}
        {...rest}
      />
      {error && <small style={{ color: "var(--error)" }}>{error}</small>}
    </div>
  );
}
