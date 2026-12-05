import { useNavigate } from "react-router";

import { BackLink } from "@/components/BackLink/index.ts";
import { SubscriptionForm } from "@/components/SubscriptionForm/index.ts";

export function AddSubscriptionPage() {
  const navigate = useNavigate();

  return (
    <section className="max-w-xl" aria-labelledby="page-title">
      <BackLink to="/subscriptions">Subscriptions</BackLink>

      <header className="mt-3 mb-6">
        <title>Add subscription - ForexLedger</title>
        <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
          Add subscription
        </h1>
        <p className="mt-1.5 text-muted">
          A regular charge, like a streaming service or a gym.
        </p>
      </header>

      <div className="rounded-control border border-border bg-surface p-5 shadow-card md:p-7">
        <SubscriptionForm
          onSaved={() => {
            void navigate("/subscriptions");
          }}
        />
      </div>
    </section>
  );
}
