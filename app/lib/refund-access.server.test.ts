import { describe, it, expect, vi, beforeEach } from "vitest";
import { count, eq } from "drizzle-orm";

// Each test runs against a fresh in-memory database built from the real
// migrations, so the queries under test are the ones production runs.
vi.mock("~/db", async () => {
  const { default: Database } = await import("better-sqlite3");
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const schema = await import("~/db/schema");

  let current: ReturnType<typeof drizzle<typeof schema>>;

  function reset() {
    const sqlite = new Database(":memory:");
    sqlite.pragma("foreign_keys = ON");
    current = drizzle(sqlite, { schema });
    migrate(current, { migrationsFolder: "drizzle" });
  }

  reset();

  return {
    resetTestDb: reset,
    db: new Proxy({} as typeof current, {
      get(_target, prop) {
        const value = Reflect.get(current, prop);
        return typeof value === "function" ? value.bind(current) : value;
      },
    }),
  };
});

import * as dbModule from "~/db";
import {
  categories,
  courses,
  CourseStatus,
  enrollments,
  lessonProgress,
  LessonProgressStatus,
  lessons,
  modules,
  purchases,
  refunds,
  RefundStatus,
  users,
  UserRole,
  videoWatchEvents,
} from "~/db/schema";
import { isActivelyEnrolled } from "~/lib/enrollment.server";
import { decideRefundRequest } from "~/lib/refund-requests.server";

const { db } = dbModule;

function resetTestDb() {
  // Added by the mock above; not part of the real module.
  (dbModule as unknown as { resetTestDb: () => void }).resetTestDb();
}

type World = {
  studentId: number;
  adminId: number;
  courseId: number;
  refundRequestId: number;
};

/**
 * One Student enrolled in one course, with some Progress and a Pending Refund
 * Request on their Purchase.
 */
function seedWorld(): World {
  const admin = db
    .insert(users)
    .values({ name: "Admin", email: "admin@test.dev", role: UserRole.Admin })
    .returning()
    .get();
  const instructor = db
    .insert(users)
    .values({
      name: "Instructor",
      email: "instructor@test.dev",
      role: UserRole.Instructor,
    })
    .returning()
    .get();
  const student = db
    .insert(users)
    .values({
      name: "Student",
      email: "student@test.dev",
      role: UserRole.Student,
    })
    .returning()
    .get();
  const category = db
    .insert(categories)
    .values({ name: "Dev", slug: "dev" })
    .returning()
    .get();
  const course = db
    .insert(courses)
    .values({
      title: "Course",
      slug: "course",
      description: "A course",
      salesCopy: "Buy it",
      instructorId: instructor.id,
      categoryId: category.id,
      status: CourseStatus.Published,
      price: 5000,
    })
    .returning()
    .get();
  const mod = db
    .insert(modules)
    .values({ courseId: course.id, title: "Module", position: 1 })
    .returning()
    .get();
  const [first, second] = [1, 2].map((position) =>
    db
      .insert(lessons)
      .values({ moduleId: mod.id, title: `Lesson ${position}`, position })
      .returning()
      .get()
  );

  db.insert(enrollments)
    .values({ userId: student.id, courseId: course.id })
    .run();
  const purchase = db
    .insert(purchases)
    .values({
      userId: student.id,
      courseId: course.id,
      amountPaid: 4000,
      createdAt: "2026-12-01T10:00:00.000Z",
    })
    .returning()
    .get();

  db.insert(lessonProgress)
    .values({
      userId: student.id,
      lessonId: first.id,
      status: LessonProgressStatus.Completed,
      completedAt: "2026-12-02T10:00:00.000Z",
    })
    .run();
  db.insert(videoWatchEvents)
    .values([
      {
        userId: student.id,
        lessonId: first.id,
        eventType: "progress",
        positionSeconds: 300,
      },
      {
        userId: student.id,
        lessonId: second.id,
        eventType: "progress",
        positionSeconds: 60,
      },
    ])
    .run();

  const refundRequest = db
    .insert(refunds)
    .values({ purchaseId: purchase.id, reason: "Not what I expected." })
    .returning()
    .get();

  return {
    studentId: student.id,
    adminId: admin.id,
    courseId: course.id,
    refundRequestId: refundRequest.id,
  };
}

function progressSnapshot(studentId: number) {
  return {
    lessonProgress: db
      .select()
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, studentId))
      .all(),
    videoWatchEvents: db
      .select()
      .from(videoWatchEvents)
      .where(eq(videoWatchEvents.userId, studentId))
      .all(),
    enrollments: db
      .select({ count: count() })
      .from(enrollments)
      .where(eq(enrollments.userId, studentId))
      .get()?.count,
  };
}

function refundStatus(refundRequestId: number) {
  return db
    .select({ status: refunds.status })
    .from(refunds)
    .where(eq(refunds.id, refundRequestId))
    .get()?.status;
}

let world: World;

beforeEach(() => {
  resetTestDb();
  world = seedWorld();
  // The decision email goes to the server log; keep test output quiet.
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("access while a Refund Request is Pending", () => {
  it("keeps the Student's access", () => {
    expect(refundStatus(world.refundRequestId)).toBe(RefundStatus.Pending);
    expect(isActivelyEnrolled(world.studentId, world.courseId)).toBe(true);
  });
});

describe("approving a Refund Request", () => {
  it("ends the Student's access at the moment of approval", () => {
    const decided = decideRefundRequest(
      world.refundRequestId,
      "approve",
      world.adminId
    );

    expect(decided).toBe(true);
    expect(refundStatus(world.refundRequestId)).toBe(RefundStatus.Approved);
    expect(isActivelyEnrolled(world.studentId, world.courseId)).toBe(false);
  });

  it("keeps the Student's Progress", () => {
    const before = progressSnapshot(world.studentId);

    decideRefundRequest(world.refundRequestId, "approve", world.adminId);

    expect(progressSnapshot(world.studentId)).toEqual(before);
    expect(before.lessonProgress).toHaveLength(1);
    expect(before.videoWatchEvents).toHaveLength(2);
  });

  it("restores access and Progress when the Student buys the course again", () => {
    const before = progressSnapshot(world.studentId);
    decideRefundRequest(world.refundRequestId, "approve", world.adminId);

    db.insert(purchases)
      .values({
        userId: world.studentId,
        courseId: world.courseId,
        amountPaid: 4000,
        createdAt: "2026-12-20T10:00:00.000Z",
      })
      .run();

    expect(isActivelyEnrolled(world.studentId, world.courseId)).toBe(true);
    expect(progressSnapshot(world.studentId)).toEqual(before);
  });
});

describe("declining a Refund Request", () => {
  it("keeps the Student's access and Progress", () => {
    const before = progressSnapshot(world.studentId);

    const decided = decideRefundRequest(
      world.refundRequestId,
      "decline",
      world.adminId
    );

    expect(decided).toBe(true);
    expect(refundStatus(world.refundRequestId)).toBe(RefundStatus.Declined);
    expect(isActivelyEnrolled(world.studentId, world.courseId)).toBe(true);
    expect(progressSnapshot(world.studentId)).toEqual(before);
  });
});

describe("a decided Refund Request", () => {
  it("cannot be decided again", () => {
    decideRefundRequest(world.refundRequestId, "approve", world.adminId);

    const second = decideRefundRequest(
      world.refundRequestId,
      "decline",
      world.adminId
    );

    expect(second).toBe(false);
    expect(refundStatus(world.refundRequestId)).toBe(RefundStatus.Approved);
    expect(isActivelyEnrolled(world.studentId, world.courseId)).toBe(false);
  });
});
