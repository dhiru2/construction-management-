import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

function Input({
  className,
  type,
  autoComplete = "off",
  autoCorrect = "off",
  spellCheck = false,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      autoComplete={autoComplete}
      autoCorrect={autoCorrect}
      spellCheck={spellCheck}
      data-1p-ignore="true"
      data-lpignore="true"
      data-form-type="other"
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-2xl border border-slate-200/80 bg-white px-4 py-1 text-[15px] font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-slate-400 focus-visible:border-[#164BB8] focus-visible:ring-3 focus-visible:ring-[#164BB8]/15 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 aria-invalid:border-[#DC2626] aria-invalid:ring-3 aria-invalid:ring-[#DC2626]/15",
        className
      )}
      {...props}
    />
  )
}

export { Input }
