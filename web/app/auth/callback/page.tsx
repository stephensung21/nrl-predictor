import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCallback } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Signing in · Full Credit" };

/** Where Google and the email link return to. With Supabase this turns Google's token, or the link's code, into a session. */
export default function Page() {
  return (
    <main>
      <Suspense fallback={<p className="pt-10 text-muted">Signing you in…</p>}>
        <AuthCallback />
      </Suspense>
    </main>
  );
}
