import type { ReactNode } from "react";
import { Timer } from "lucide-react";
import { Card } from "./ui/card";
export function AccountPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Card className="w-full max-w-md gap-5 rounded-lg p-6 sm:p-9">
        <div className="flex items-center gap-2 font-semibold text-ring">
          <Timer aria-hidden />
          BabySitter Timer
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {children}
      </Card>
    </main>
  );
}
