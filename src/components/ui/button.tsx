import type { ComponentProps } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-blue-700 text-white hover:bg-blue-800 active:bg-blue-900",
  secondary: "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 active:bg-slate-100",
  danger: "bg-red-700 text-white hover:bg-red-800 active:bg-red-900",
  ghost: "bg-transparent text-slate-700 hover:bg-slate-100 active:bg-slate-200",
};

// 태블릿 터치를 고려해 md도 높이 44px 이상, lg는 56px
const SIZE: Record<ButtonSize, { height: string; padding: string; text: string }> = {
  md: { height: "min-h-11", padding: "px-4", text: "text-base" },
  lg: { height: "min-h-14", padding: "px-6", text: "text-lg" },
};

/** 화면이 높이(min-h-…)·좌우 여백(px-…)을 주면 그 값을 쓴다 — 기본값과 겹치면 어느 쪽이 이길지 정해지지 않아서(F-16) */
function sizeClasses(size: ButtonSize, className: string | undefined): string[] {
  const given = className ?? "";
  const { height, padding, text } = SIZE[size];
  return [/(^|\s)min-h-/.test(given) ? "" : height, /(^|\s)px-/.test(given) ? "" : padding, text];
}

export type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors",
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-500",
        "disabled:cursor-not-allowed disabled:opacity-50",
        VARIANT[variant],
        ...sizeClasses(size, className),
        className,
      )}
      {...props}
    />
  );
}
