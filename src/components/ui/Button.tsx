import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold leading-none tracking-[-0.005em] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-500 dark:focus-visible:outline-[color:var(--shell-active-accent)] focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 dark:disabled:opacity-70 active:scale-[0.98]",
  {
    variants: {
      variant: {
        primary:
          "bg-indigo-600 text-white hover:bg-indigo-700",
        destructive:
          "bg-red-600 text-white hover:bg-red-700",
        outline:
          "border border-[color:var(--button-border,var(--shell-border))] bg-[var(--button-secondary-bg,var(--shell-workspace))] text-[var(--shell-text)] hover:bg-[var(--button-secondary-hover,var(--shell-hover))]",
        secondary:
          "border border-[color:var(--button-border,var(--shell-border))] bg-[var(--button-secondary-bg,var(--shell-elevated))] text-[var(--shell-text)] hover:bg-[var(--button-secondary-hover,var(--shell-hover))]",
        ghost:
          "text-[var(--shell-text-secondary)] hover:bg-[var(--shell-hover)] hover:text-[var(--shell-text)]",
        link: "text-indigo-400 light:text-indigo-600 underline-offset-4 hover:underline",
        success:
          "bg-emerald-700 text-white hover:bg-emerald-800",
        warning:
          "bg-amber-500 text-white hover:bg-amber-600",
        danger:
          "bg-red-600 text-white hover:bg-red-700",
      },
      size: {
        default: "h-10 px-4 py-2 text-sm",
        mini: "h-8 px-3 text-xs rounded-lg",
        sm: "h-9 px-3.5 text-xs sm:text-sm rounded-lg",
        lg: "h-11 px-5 py-2.5 text-sm sm:text-base rounded-xl",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export default Button;
export { Button, buttonVariants };
