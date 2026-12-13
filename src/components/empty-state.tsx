import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Usually the button that fixes the emptiness. */
  children?: ReactNode;
};

export function EmptyState({ icon: Icon, title, description, children }: EmptyStateProps) {
  return (
    <div className="surface flex flex-col items-center gap-4 px-6 py-16 text-center">
      <span className="bg-accent text-primary flex size-12 items-center justify-center rounded-full">
        <Icon className="size-6" aria-hidden />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-lg font-medium">{title}</p>
        <p className="text-muted-foreground max-w-sm text-[0.9375rem]">{description}</p>
      </div>
      {children}
    </div>
  );
}
