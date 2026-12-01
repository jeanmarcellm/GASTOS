import { redirect } from "next/navigation";
import { MobileNav, Sidebar } from "@/components/nav";
import { NewTransactionProvider } from "@/components/new-transaction";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import type { Category, CreditCard } from "@/lib/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const [{ data: profile }, { data: categories }, { data: cards }] = await Promise.all([
    supabase.from("profiles").select("full_name").maybeSingle(),
    supabase.from("categories").select("*").order("name"),
    supabase.from("credit_cards").select("*").order("name"),
  ]);
  const me = { name: profile?.full_name || user.email || "", email: user.email ?? "" };

  return (
    <NewTransactionProvider categories={(categories ?? []) as Category[]} cards={(cards ?? []) as CreditCard[]}>
      <div className="grid min-h-screen flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[84px_minmax(0,1fr)]">
        <Sidebar user={me} />
        <main className="flex min-w-0 flex-col gap-[18px] px-4 pt-6 pb-28 sm:px-6 lg:pt-[26px] lg:pr-7 lg:pb-10 lg:pl-1">
          {children}
        </main>
      </div>
      <MobileNav user={me} />
    </NewTransactionProvider>
  );
}
