import React from "react"
import { cn } from "@/lib/utils"
import { cva, type VariantProps } from "class-variance-authority"

const emptyMediaVariants = cva(
  "flex items-center justify-center rounded-full bg-muted/50 mb-4",
  {
    variants: {
      variant: {
        icon: "h-20 w-20 text-muted-foreground",
        image: "",
      },
    },
    defaultVariants: {
      variant: "icon",
    },
  }
)

export interface EmptyProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode // SỬA Ở ĐÂY: Dùng ReactNode để nhận thẻ JSX <Icon />
  title: string
  description?: string
  action?: React.ReactNode
}

export function Empty({
  icon,
  title,
  description,
  action,
  className,
  ...props
}: EmptyProps) {
  return (
    <div
      className={cn(
        "flex min-h-[400px] flex-col items-center justify-center rounded-md border border-dashed p-8 text-center animate-in fade-in-50",
        className
      )}
      {...props}
    >
      {icon && (
        <div className={cn(emptyMediaVariants({ variant: "icon" }))}>
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}