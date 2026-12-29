import { describe, it, expect } from "vitest";
import { RefundStatus } from "~/db/schema";
import {
  buildRefundDecisionEmail,
  daysFromPurchaseToRequest,
  progressPercent,
  resolutionFor,
} from "./refund-requests";

const decidedAt = new Date("2026-12-29T10:00:00.000Z");

describe("resolutionFor", () => {
  it("approves for the full amount the Student paid", () => {
    expect(resolutionFor("approve", 4999, 7, decidedAt)).toEqual({
      status: RefundStatus.Approved,
      amountRefunded: 4999,
      resolvedAt: "2026-12-29T10:00:00.000Z",
      resolvedByUserId: 7,
    });
  });

  it("declines without refunding anything", () => {
    expect(resolutionFor("decline", 4999, 7, decidedAt)).toEqual({
      status: RefundStatus.Declined,
      amountRefunded: null,
      resolvedAt: "2026-12-29T10:00:00.000Z",
      resolvedByUserId: 7,
    });
  });
});

describe("progressPercent", () => {
  it("rounds lessons completed out of the total to a whole percent", () => {
    expect(progressPercent(1, 3)).toBe(33);
    expect(progressPercent(2, 3)).toBe(67);
  });

  it("is 0 for a course with no lessons", () => {
    expect(progressPercent(0, 0)).toBe(0);
  });
});

describe("daysFromPurchaseToRequest", () => {
  it("counts whole days between the Purchase and the Refund Request", () => {
    expect(
      daysFromPurchaseToRequest(
        "2026-12-01T09:00:00.000Z",
        "2026-12-04T08:00:00.000Z"
      )
    ).toBe(2);
  });

  it("is 0 for a request on the day of purchase", () => {
    expect(
      daysFromPurchaseToRequest(
        "2026-12-01T09:00:00.000Z",
        "2026-12-01T10:00:00.000Z"
      )
    ).toBe(0);
  });
});

describe("buildRefundDecisionEmail", () => {
  const student = {
    studentName: "Ada",
    studentEmail: "ada@example.com",
    courseTitle: "Intro to TypeScript",
    amount: 4999,
  };

  it("tells an approved Student the amount and that access has ended", () => {
    const email = buildRefundDecisionEmail({ ...student, decision: "approve" });

    expect(email.to).toBe("ada@example.com");
    expect(email.subject).toBe("Refund approved — Intro to TypeScript");
    expect(email.body).toContain("$49.99");
    expect(email.body).toContain("no longer have access");
  });

  it("tells a declined Student they keep access", () => {
    const email = buildRefundDecisionEmail({ ...student, decision: "decline" });

    expect(email.subject).toBe("Refund declined — Intro to TypeScript");
    expect(email.body).toContain("declined");
    expect(email.body).toContain("still have full access");
    expect(email.body).not.toContain("$49.99");
  });
});
