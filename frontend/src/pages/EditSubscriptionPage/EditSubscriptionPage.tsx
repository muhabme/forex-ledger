import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";

import { ApiError } from "@/api/client/api-client.ts";
import {
  subscriptionsMutationOptions,
  subscriptionsQueryOptions,
} from "@/api/queries/subscriptions.ts";
import { BackLink } from "@/components/BackLink/index.ts";
import { ConfirmDelete } from "@/components/ConfirmDelete/index.ts";
import { QueryState } from "@/components/QueryState/index.ts";
import { SubscriptionForm } from "@/components/SubscriptionForm/index.ts";

export function EditSubscriptionPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const subscriptionQuery = useQuery(subscriptionsQueryOptions.detail(id));
  const isMissing =
    subscriptionQuery.error instanceof ApiError &&
    subscriptionQuery.error.status === 404;

  function goToList() {
    void navigate("/subscriptions");
  }

  return (
    <section className="max-w-xl" aria-labelledby="page-title">
      <BackLink to="/subscriptions">Subscriptions</BackLink>

      <header className="mt-3 mb-6">
        <title>Edit subscription - ForexLedger</title>
        <h1 id="page-title" className="text-[1.75rem] md:text-[2rem]">
          Edit subscription
        </h1>
      </header>

      <QueryState
        query={subscriptionQuery}
        loading="Loading the subscription..."
        error={
          isMissing
            ? "This subscription doesn't exist. It may have been deleted."
            : "Could not load the subscription."
        }
      >
        {(subscription) => (
          <div className="grid gap-6">
            <div className="rounded-control border border-border bg-surface p-5 shadow-card md:p-7">
              <SubscriptionForm
                subscription={subscription}
                onSaved={goToList}
              />
            </div>

            <DeleteSubscription id={subscription.id} onDeleted={goToList} />
          </div>
        )}
      </QueryState>
    </section>
  );
}

function DeleteSubscription({
  id,
  onDeleted,
}: {
  id: string;
  onDeleted: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation(
    subscriptionsMutationOptions.delete(queryClient, id),
  );

  return (
    <ConfirmDelete
      noun="subscription"
      note="The expenses it already charged are kept."
      mutation={mutation}
      onDeleted={onDeleted}
    />
  );
}
