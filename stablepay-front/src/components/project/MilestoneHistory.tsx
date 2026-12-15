import { formatDate, shortAddr } from "@/lib/formatters";
import { MilestonePayment } from "@/components/project/MilestonePayment";
import { LinkifiedText, linkify } from "@/components/shared/LinkifiedText";

type MilestoneHistoryProps = {
  milestone: {
    amount: string;
    disputeOpenedAt?: string | null;
    disputeEscalatedAt?: string | null;
    paidAt?: string | null;
    resolutionNote?: string | null;
    autoApproved?: boolean | null;
  };
  /** Milestone status as shown on the page (after local overrides). */
  status: string;
  /** Status the milestone is waiting to reach after a confirmed tx, if any. */
  processingAs?: string;
  locallyPaid: boolean;
  locallyDisputed: boolean;
  /** Texts from the backend, or the local copy until the backend has them. */
  deliveryText?: string | null;
  disputeReason?: string | null;
  disputeOpenedBy?: string | null;
  disputeOpenedAt?: string | null;
  sellerResponse?: string | null;
  escalationReason?: string | null;
  sellerAward?: string | null;
  buyer?: string;
  buyerCompany?: string | null;
  sellerCompany?: string | null;
};

/** Read-only record of what happened to a milestone: delivery, dispute, escalation, approval, payment. */
export function MilestoneHistory({
  milestone: m,
  status,
  processingAs,
  locallyPaid,
  locallyDisputed,
  deliveryText,
  disputeReason,
  disputeOpenedBy,
  disputeOpenedAt,
  sellerResponse,
  escalationReason,
  sellerAward,
  buyer,
  buyerCompany,
  sellerCompany,
}: MilestoneHistoryProps) {
  const hadDispute = !!m.disputeOpenedAt;
  const isDisputeOutcome =
    status === "RESOLVED" || ((status === "PAID" || status === "REFUNDED") && hadDispute);
  const showDisputeBox =
    (status === "DISPUTED" || isDisputeOutcome || locallyDisputed) &&
    (processingAs == null || processingAs === "DISPUTED");
  // sellerEscalate overwrites disputeOpenedBy with the seller on-chain, but only a
  // buyer-opened dispute can be escalated — so an escalated dispute was opened by the buyer.
  const openedBy = m.disputeEscalatedAt ? buyer : disputeOpenedBy;
  const isByBuyer = openedBy?.toLowerCase() === buyer?.toLowerCase();

  return (
    <>
      {deliveryText && (
        <div className="mt-3 rounded-lg border border-zinc-900 bg-zinc-50 p-3 text-xs">
          <p className="mb-1 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Seller delivery message</p>
          <LinkifiedText text={deliveryText} className="whitespace-pre-wrap break-words text-zinc-800" />
        </div>
      )}
      {(status === "ESCALATED" || processingAs === "ESCALATED") && (
        // Two blocks with their own red line, so the buyer's and the seller's notes read as separate entries
        <div className="mt-3 space-y-1 text-xs">
          <div className="border-l-2 border-red-500 bg-zinc-50 px-3 py-2 rounded-r-md space-y-1">
            <p className="mb-1.5 font-semibold text-red-600 uppercase tracking-wider text-[10px]">Escalated</p>
            <p className="text-zinc-700">
              <span className="font-semibold text-zinc-900">Buyer opened dispute:</span>{" "}
              {buyerCompany ?? (buyer ? shortAddr(buyer) : "Buyer")}
              {m.disputeOpenedAt && <span className="text-zinc-400"> · {formatDate(m.disputeOpenedAt)}</span>}
            </p>
            {disputeReason && (
              <p className="text-zinc-800">
                <span className="font-semibold text-zinc-900">Dispute reason:</span> {linkify(disputeReason)}
              </p>
            )}
          </div>
          <div className="border-l-2 border-red-500 bg-zinc-50 px-3 py-2 rounded-r-md space-y-1">
            <p className="text-zinc-700">
              <span className="font-semibold text-zinc-900">Seller escalated to admin</span>
              {m.disputeEscalatedAt && <span className="text-zinc-400"> · {formatDate(m.disputeEscalatedAt)}</span>}
            </p>
            {escalationReason && (
              <p className="text-zinc-800">
                <span className="font-semibold text-zinc-900">Escalation reason:</span> {linkify(escalationReason)}
              </p>
            )}
            <p className="text-zinc-500 italic">The platform is reviewing and will resolve this dispute.</p>
          </div>
        </div>
      )}
      {showDisputeBox && (
        // Separate blocks for the buyer's side, the seller's side and the decision, so each reads on its own
        <div className="mt-3 space-y-1 text-xs">
          <div className="border-l-2 border-red-500 bg-zinc-50 px-3 py-2 rounded-r-md space-y-1">
            <p className="mb-1.5 font-semibold text-red-600 uppercase tracking-wider text-[10px]">Dispute</p>
            {openedBy && (
              <p className="text-zinc-700">
                <span className="font-semibold text-zinc-900">Opened by ({isByBuyer ? "Buyer" : "Seller"}):</span>{" "}
                {(isByBuyer ? buyerCompany : sellerCompany) ?? shortAddr(openedBy)}
                {disputeOpenedAt && <span className="text-zinc-400"> · {formatDate(disputeOpenedAt)}</span>}
              </p>
            )}
            {disputeReason && (
              <p className="whitespace-pre-wrap break-words text-zinc-800">
                <span className="font-semibold text-zinc-900">Reason:</span> {linkify(disputeReason)}
              </p>
            )}
          </div>
          {(sellerResponse || (isDisputeOutcome && (m.disputeEscalatedAt || escalationReason))) && (
            <div className="border-l-2 border-red-500 bg-zinc-50 px-3 py-2 rounded-r-md space-y-1">
              {sellerResponse && (
                <p className="whitespace-pre-wrap break-words text-zinc-800">
                  <span className="font-semibold text-zinc-900">Seller&apos;s response:</span> {linkify(sellerResponse)}
                </p>
              )}
              {isDisputeOutcome && m.disputeEscalatedAt && (
                <p className="text-zinc-700">
                  <span className="font-semibold text-zinc-900">Seller escalated to admin</span>
                  <span className="text-zinc-400"> · {formatDate(m.disputeEscalatedAt)}</span>
                </p>
              )}
              {isDisputeOutcome && escalationReason && (
                <p className="whitespace-pre-wrap break-words text-zinc-800">
                  <span className="font-semibold text-zinc-900">Escalation reason:</span> {linkify(escalationReason)}
                </p>
              )}
            </div>
          )}
          {isDisputeOutcome && (m.paidAt || m.resolutionNote) && (
            <div className="border-l-2 border-blue-500 bg-zinc-50 px-3 py-2 rounded-r-md space-y-1">
              <p className="mb-1.5 font-semibold text-blue-600 uppercase tracking-wider text-[10px]">Decision</p>
              {m.resolutionNote && (
                <p className="whitespace-pre-wrap break-words text-zinc-800">
                  <span className="font-semibold text-zinc-900">Decision by StablePay:</span> {linkify(m.resolutionNote)}
                </p>
              )}
              {m.paidAt && (
                <p className="text-zinc-700">
                  <span className="font-semibold text-zinc-900">Settled:</span> {formatDate(m.paidAt)}
                </p>
              )}
            </div>
          )}
        </div>
      )}
      {status === "PAID" && !hadDispute && (locallyPaid || processingAs == null) && (
        <div className="mt-3 border-l-2 border-blue-500 bg-zinc-50 px-3 py-2 text-xs rounded-r-md">
          <p className="font-semibold text-zinc-500 uppercase tracking-wider text-[10px] mb-1">Approval</p>
          <p className="text-zinc-800">
            {m.autoApproved === true
              ? "Auto-approved. The seller claimed the payment after the approval window ended."
              : m.autoApproved === false
                ? "Approved by the buyer. Payment released to the seller."
                : "Payment released to the seller."}
          </p>
        </div>
      )}
      {["PAID", "REFUNDED", "RESOLVED"].includes(status) && (
        <MilestonePayment amount={m.amount} status={status} hadDispute={hadDispute} sellerAward={sellerAward} />
      )}
    </>
  );
}
