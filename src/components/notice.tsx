import type { ReactNode } from "react";

export function Notice({
  title,
  description,
  action,
  role,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  role?: "alert" | "status";
}) {
  return (
    <div
      role={role}
      className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-ink/50 bg-panel px-6 py-16 text-center"
    >
      <h2 className="font-heading text-2xl">{title}</h2>
      <p className="max-w-md text-muted-foreground">{description}</p>
      {action}
    </div>
  );
}
