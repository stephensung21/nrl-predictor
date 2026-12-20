import type { Metadata } from "next";
import { AdminGate, Invites, Margin, Runs, Section, Tippers } from "@/components/admin-panel";
import { SampleNote } from "@/components/sample-note";
import { tippingLive } from "@/lib/supabase";
import { round10 } from "@/lib/sample";

export const metadata: Metadata = { title: "Admin · Full Credit", robots: { index: false } };

export default function AdminPage() {
  return (
    <main>
      <AdminGate>
        <div className="pt-4">
          <h1 className="headline">Admin</h1>
          <p className="support mt-1">{tippingLive ? "Times in Sydney" : `Round ${round10.round}, tipping open. Times in Sydney`}</p>
        </div>

        <div className="lg:grid lg:grid-cols-2 lg:gap-x-16">
          <Section id="invites" title="Invites">
            <Invites />
          </Section>

          <Section id="tippers" title="Tippers" meta={tippingLive ? undefined : `Round ${round10.round}`}>
            <Tippers />
          </Section>

          <Section id="margin" title="Margin game">
            <Margin />
          </Section>

          <Section id="pipeline" title="Pipeline" meta="Last 4 runs">
            <Runs />
          </Section>
        </div>
      </AdminGate>

      {!tippingLive && (
      <SampleNote>
        The tippers, invites and pipeline runs are made up; the fixtures are the real Rounds {round10.round} and {round10.round + 1}.
        Removing someone here only takes them off this list; live, it deletes their account and tips. In the sample anyone can
        open this page; live, only the admin can.
      </SampleNote>
      )}
    </main>
  );
}
