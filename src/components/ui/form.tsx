import type { ComponentProps } from "react";
import { cn } from "./cn";

const FIELD =
  "block min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 " +
  "placeholder:text-slate-400 focus:border-blue-600 focus:outline-2 focus:outline-blue-200 " +
  "disabled:bg-slate-100 aria-invalid:border-red-600";

/**
 * 너비: 화면이 너비(w-…)를 주면 그 너비, 안 주면 줄 전체(w-full).
 * 예전에는 w-full을 늘 붙여서 화면이 준 w-28 같은 너비가 무시되고 한 행이 여러 줄로 쪼개졌다(F-16).
 */
function fieldWidth(className: string | undefined): string | false {
  return !/(^|\s)w-/.test(className ?? "") && "w-full";
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("mb-1 block text-sm font-semibold text-slate-700", className)} {...props} />;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(FIELD, fieldWidth(className), className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(FIELD, fieldWidth(className), "pr-8", className)} {...props} />;
}

/** 입력칸 아래 오류 문구. id를 입력칸의 aria-describedby로 연결한다. */
export function FieldError({ className, ...props }: ComponentProps<"p">) {
  return <p role="alert" className={cn("mt-1 text-sm font-medium text-red-700", className)} {...props} />;
}
