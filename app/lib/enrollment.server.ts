import { and, eq, sql } from "drizzle-orm";
import { db } from "~/db";
import { enrollments, purchases, refunds, RefundStatus } from "~/db/schema";

export function findEnrollment(userId: number, courseId: number) {
  return db
    .select()
    .from(enrollments)
    .where(
      and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId))
    )
    .get();
}

/**
 * A Refunded Purchase is one whose Refund Request an admin approved. Only the
 * Student's latest Purchase counts, so buying the course again restores access.
 */
export function hasRefundedPurchase(userId: number, courseId: number) {
  const latestPurchase = db
    .select({ id: purchases.id })
    .from(purchases)
    .where(and(eq(purchases.userId, userId), eq(purchases.courseId, courseId)))
    .orderBy(sql`${purchases.createdAt} desc`, sql`${purchases.id} desc`)
    .get();

  if (!latestPurchase) return false;

  const approved = db
    .select({ id: refunds.id })
    .from(refunds)
    .where(
      and(
        eq(refunds.purchaseId, latestPurchase.id),
        eq(refunds.status, RefundStatus.Approved)
      )
    )
    .get();

  return !!approved;
}

/**
 * Enrolled and not refunded: the Student still has access to the course.
 */
export function isActivelyEnrolled(userId: number, courseId: number) {
  return (
    !!findEnrollment(userId, courseId) && !hasRefundedPurchase(userId, courseId)
  );
}
