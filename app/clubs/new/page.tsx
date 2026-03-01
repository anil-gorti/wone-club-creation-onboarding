import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { ClubSetupForm } from "./_components/club-setup-form";

export const dynamic = "force-dynamic";

export default async function NewClubPage() {
  const { userId } = await auth();

  // Any authenticated user can create a club -- not admin-gated
  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="container mx-auto py-12 px-4 max-w-2xl">
        <div className="mb-10 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-orange-600 uppercase mb-3">
            <span className="h-px w-6 bg-orange-400 block" />
            WONE
          </div>
          <h1 className="text-3xl font-bold text-stone-900 tracking-tight">
            Set up your club
          </h1>
          <p className="text-stone-500 text-sm leading-relaxed max-w-md">
            This takes under two minutes. Once your club is live, we&apos;ll
            schedule a 30-minute session to get your athletes onboarded
            together.
          </p>
        </div>

        <ClubSetupForm />
      </div>
    </div>
  );
}
