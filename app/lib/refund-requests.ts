import { RefundStatus } from "~/db/schema";
import { formatPrice } from "~/lib/utils";

export const REFUND_DECISIONS = ["approve", "decline"] as const;
export type RefundDecision = (typeof REFUND_DECISIONS)[number];

/**
 * What an Admin's decision writes onto a Pending Refund Request. An approval
 * is always for the full amount the Student paid; a decline refunds nothing.
 */
export function resolutionFor(
  decision: RefundDecision,
  amountPaid: number,
  adminId: number,
  decidedAt: Date
) {
  return {
    status:
      decision === "approve" ? RefundStatus.Approved : RefundStatus.Declined,
    amountRefunded: decision === "approve" ? amountPaid : null,
    resolvedAt: decidedAt.toISOString(),
    resolvedByUserId: adminId,
  };
}

/** Lessons completed out of the course's total, as a whole percent. */
export function progressPercent(lessonsCompleted: number, lessonCount: number) {
  if (lessonCount === 0) return 0;
  return Math.round((lessonsCompleted / lessonCount) * 100);
}

/** Whole days from the Purchase to the Refund Request. */
export function daysFromPurchaseToRequest(
  purchasedAt: string,
  requestedAt: string
) {
  const elapsed =
    new Date(requestedAt).getTime() - new Date(purchasedAt).getTime();
  return Math.max(0, Math.floor(elapsed / 86_400_000));
}

/**
 * The email the Student gets once an Admin decides their Refund Request.
 * There is no mail transport wired up yet, so it goes to the server log.
 */
export function buildRefundDecisionEmail(input: {
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  amount: number;
  decision: RefundDecision;
}) {
  const approved = input.decision === "approve";

  return {
    to: input.studentEmail,
    subject: `Refund ${approved ? "approved" : "declined"} — ${input.courseTitle}`,
    body: [
      `Hi ${input.studentName},`,
      "",
      ...(approved
        ? [
            `Your Refund Request for "${input.courseTitle}" was approved. You will get back ${formatPrice(input.amount)}, the full amount you paid.`,
            "You no longer have access to the course. Your progress is kept, so if you buy it again you can pick up where you left off.",
          ]
        : [
            `Your Refund Request for "${input.courseTitle}" was declined.`,
            "You still have full access to the course.",
          ]),
      "",
      "— The Cadence team",
    ].join("\n"),
  };
}
