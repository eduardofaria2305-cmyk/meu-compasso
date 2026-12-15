import { requireUser } from "@/lib/auth";
import { BottomNav, Sidebar } from "@/components/nav";
import { Reminders } from "@/components/reminders";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-dvh">
      <Sidebar name={user.name} />
      <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 px-5 pb-32 pt-6 md:px-8 lg:pb-12 lg:pt-10">{children}</main>
      <BottomNav />
      <Reminders />
    </div>
  );
}
