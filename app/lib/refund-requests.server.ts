import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "~/db";
import {
  courses,
  lessonProgress,
  LessonProgressStatus,
  lessons,
  modules,
  purchases,
  refunds,
  RefundStatus,
  users,
  videoWatchEvents,
} from "~/db/schema";
import {
  buildRefundDecisionEmail,
  daysFromPurchaseToRequest,
  progressPercent,
  resolutionFor,
  type RefundDecision,
} from "~/lib/refund-requests";

function getLessonIdsForCourse(courseId: number) {
  return db
    .select({ id: lessons.id })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(eq(modules.courseId, courseId))
    .all()
    .map((row) => row.id);
}

function getLessonsCompleted(studentId: number, lessonIds: number[]) {
  if (lessonIds.length === 0) return 0;

  const result = db
    .select({ count: sql<number>`count(*)` })
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.userId, studentId),
        eq(lessonProgress.status, LessonProgressStatus.Completed),
        inArray(lessonProgress.lessonId, lessonIds)
      )
    )
    .get();

  return result?.count ?? 0;
}

// Time watched is the furthest point reached in each lesson, summed — the same
// measure the refund rules use.
function getSecondsWatched(studentId: number, lessonIds: number[]) {
  if (lessonIds.length === 0) return 0;

  return db
    .select({
      furthest: sql<number>`max(${videoWatchEvents.positionSeconds})`,
    })
    .from(videoWatchEvents)
    .where(
      and(
        eq(videoWatchEvents.userId, studentId),
        inArray(videoWatchEvents.lessonId, lessonIds)
      )
    )
    .groupBy(videoWatchEvents.lessonId)
    .all()
    .reduce((total, row) => total + row.furthest, 0);
}

/** Every Pending Refund Request, oldest first, with the Student's Progress. */
export function listPendingRefundRequests() {
  const rows = db
    .select({
      id: refunds.id,
      reason: refunds.reason,
      requestedAt: refunds.requestedAt,
      amountPaid: purchases.amountPaid,
      purchasedAt: purchases.createdAt,
      studentId: users.id,
      studentName: users.name,
      studentEmail: users.email,
      courseId: courses.id,
      courseTitle: courses.title,
      courseSlug: courses.slug,
    })
    .from(refunds)
    .innerJoin(purchases, eq(refunds.purchaseId, purchases.id))
    .innerJoin(users, eq(purchases.userId, users.id))
    .innerJoin(courses, eq(purchases.courseId, courses.id))
    .where(eq(refunds.status, RefundStatus.Pending))
    .orderBy(refunds.requestedAt)
    .all();

  return rows.map((row) => {
    const lessonIds = getLessonIdsForCourse(row.courseId);
    const lessonsCompleted = getLessonsCompleted(row.studentId, lessonIds);

    return {
      ...row,
      daysAfterPurchase: daysFromPurchaseToRequest(
        row.purchasedAt,
        row.requestedAt
      ),
      lessonsCompleted,
      lessonCount: lessonIds.length,
      progressPercent: progressPercent(lessonsCompleted, lessonIds.length),
      secondsWatched: getSecondsWatched(row.studentId, lessonIds),
    };
  });
}

function getPendingRefundRequest(refundRequestId: number) {
  return db
    .select({
      id: refunds.id,
      amountPaid: purchases.amountPaid,
      studentName: users.name,
      studentEmail: users.email,
      courseTitle: courses.title,
    })
    .from(refunds)
    .innerJoin(purchases, eq(refunds.purchaseId, purchases.id))
    .innerJoin(users, eq(purchases.userId, users.id))
    .innerJoin(courses, eq(purchases.courseId, courses.id))
    .where(
      and(
        eq(refunds.id, refundRequestId),
        eq(refunds.status, RefundStatus.Pending)
      )
    )
    .get();
}

/**
 * Records an Admin's decision on a Pending Refund Request and sends the
 * Student the decision email. Returns false when the request is not Pending —
 * it was never there, or another Admin decided it first. Decisions are final.
 */
export function decideRefundRequest(
  refundRequestId: number,
  decision: RefundDecision,
  adminId: number
) {
  const refundRequest = getPendingRefundRequest(refundRequestId);
  if (!refundRequest) return false;

  // The status check in the WHERE clause makes the first decision win: a
  // second Admin acting on the same request updates nothing.
  const decided = db
    .update(refunds)
    .set(resolutionFor(decision, refundRequest.amountPaid, adminId, new Date()))
    .where(
      and(
        eq(refunds.id, refundRequestId),
        eq(refunds.status, RefundStatus.Pending)
      )
    )
    .returning({ id: refunds.id })
    .get();

  if (!decided) return false;

  const email = buildRefundDecisionEmail({
    studentName: refundRequest.studentName,
    studentEmail: refundRequest.studentEmail,
    courseTitle: refundRequest.courseTitle,
    amount: refundRequest.amountPaid,
    decision,
  });

  console.log(`[email] to=${email.to} subject=${email.subject}\n${email.body}`);

  return true;
}
