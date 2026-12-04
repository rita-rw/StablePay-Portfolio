import { parseContractError } from "@/lib/formatters";
import { txButtonLabel, type TxAction } from "@/lib/tx";

type CancelProjectProps = {
  cancel: TxAction;
};

/** Buyer can cancel a funded project and get everything back while no work has started.
 *  Shown as a quiet link under the milestones (same style as before funding), not as a big red box. */
export function CancelProject({ cancel }: CancelProjectProps) {
  return (
    <div className="mt-6 text-center">
      <p className="mb-1 text-xs text-zinc-500">
        No work has started yet, so you can still cancel and get all funds back.
      </p>
      <button
        onClick={cancel.onClick}
        disabled={cancel.isPending || cancel.isConfirming}
        className="text-sm text-zinc-500 underline transition-colors hover:text-red-500 disabled:opacity-50"
      >
        {txButtonLabel(cancel, "Cancel project & refund", "Cancelling...")}
      </button>
      {cancel.error && <p className="mt-1 text-xs text-red-500">{parseContractError(cancel.error)}</p>}
    </div>
  );
}
