import { useEffect } from "react";
import { data, isRouteErrorResponse, Link, useFetcher } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { AlertTriangle, ReceiptText } from "lucide-react";
import type { Route } from "./+types/admin.refunds";
import { db } from "~/db";
import { UserRole, users } from "~/db/schema";
import { getCurrentUserId } from "~/lib/session";
import { parseFormData } from "~/lib/validation";
import { formatDuration, formatPrice } from "~/lib/utils";
import { REFUND_DECISIONS } from "~/lib/refund-requests";
import {
  decideRefundRequest,
  listPendingRefundRequests,
} from "~/lib/refund-requests.server";
import { Card, CardContent } from "~/components/ui/card";
import { Button } from "~/components/ui/button";

const decisionSchema = z.object({
  intent: z.enum(REFUND_DECISIONS),
  refundRequestId: z.coerce.number().int(),
});

async function requireAdminId(request: Request) {
  const currentUserId = await getCurrentUserId(request);

  if (!currentUserId) {
    throw data(
      "Select a user from the DevUI panel to review Refund Requests.",
      {
        status: 401,
      }
    );
  }

  const currentUser = db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, currentUserId))
    .get();

  if (!currentUser || currentUser.role !== UserRole.Admin) {
    throw data("Only admins can review Refund Requests.", { status: 403 });
  }

  return currentUserId;
}

export function meta() {
  return [
    { title: "Refund Requests — Cadence" },
    { name: "description", content: "Approve or decline Refund Requests" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdminId(request);
  return { refundRequests: listPendingRefundRequests() };
}

export async function action({ request }: Route.ActionArgs) {
  const adminId = await requireAdminId(request);

  const formData = await request.formData();
  const parsed = parseFormData(formData, decisionSchema);

  if (!parsed.success) {
    throw data("Invalid decision.", { status: 400 });
  }

  const { intent, refundRequestId } = parsed.data;

  if (!decideRefundRequest(refundRequestId, intent, adminId)) {
    throw data(
      "This Refund Request is no longer Pending. Another admin may have already decided it.",
      { status: 409 }
    );
  }

  return { decision: intent };
}

type RefundRequestRow =
  Route.ComponentProps["loaderData"]["refundRequests"][number];

function formatWatched(seconds: number) {
  return formatDuration(Math.round(seconds / 60), true, false, false);
}

function RefundRequestRow({
  refundRequest,
}: {
  refundRequest: RefundRequestRow;
}) {
  const fetcher = useFetcher<typeof action>();
  const isDeciding = fetcher.state !== "idle";

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) return;
    toast.success(
      fetcher.data.decision === "approve"
        ? "Refund Request approved."
        : "Refund Request declined."
    );
  }, [fetcher.state, fetcher.data]);

  return (
    <tr className="border-b border-border align-top last:border-0">
      <td className="px-4 py-3">
        <div className="text-sm font-medium">{refundRequest.studentName}</div>
        <div className="text-xs text-muted-foreground">
          {refundRequest.studentEmail}
        </div>
      </td>
      <td className="px-4 py-3 text-sm">
        <Link
          to={`/courses/${refundRequest.courseSlug}`}
          className="hover:underline"
        >
          {refundRequest.courseTitle}
        </Link>
      </td>
      <td className="px-4 py-3 text-sm">
        {formatPrice(refundRequest.amountPaid)}
      </td>
      <td className="px-4 py-3 text-sm">
        <div>{new Date(refundRequest.requestedAt).toLocaleDateString()}</div>
        <div className="text-xs text-muted-foreground">
          {refundRequest.daysAfterPurchase === 0
            ? "same day as purchase"
            : `${refundRequest.daysAfterPurchase} ${
                refundRequest.daysAfterPurchase === 1 ? "day" : "days"
              } after purchase`}
        </div>
      </td>
      <td className="px-4 py-3 text-sm">
        <div>
          {refundRequest.lessonsCompleted} / {refundRequest.lessonCount} lessons
        </div>
        <div className="text-xs text-muted-foreground">
          {refundRequest.progressPercent}% completed
        </div>
      </td>
      <td className="px-4 py-3 text-sm">
        {formatWatched(refundRequest.secondsWatched)}
      </td>
      <td className="max-w-xs px-4 py-3 text-sm">{refundRequest.reason}</td>
      <td className="px-4 py-3">
        <fetcher.Form method="post" className="flex gap-2">
          <input
            type="hidden"
            name="refundRequestId"
            value={refundRequest.id}
          />
          <Button
            type="submit"
            name="intent"
            value="approve"
            size="sm"
            disabled={isDeciding}
          >
            Approve
          </Button>
          <Button
            type="submit"
            name="intent"
            value="decline"
            size="sm"
            variant="outline"
            disabled={isDeciding}
          >
            Decline
          </Button>
        </fetcher.Form>
      </td>
    </tr>
  );
}

const COLUMNS = [
  "Student",
  "Course",
  "Amount paid",
  "Requested",
  "Progress",
  "Time watched",
  "Reason",
  "Decision",
];

export default function AdminRefunds({ loaderData }: Route.ComponentProps) {
  const { refundRequests } = loaderData;

  return (
    <div className="mx-auto max-w-7xl p-6 lg:p-8">
      <nav className="mb-6 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">Refund Requests</span>
      </nav>

      <div className="mb-8">
        <h1 className="text-3xl font-bold">Refund Requests</h1>
        <p className="mt-1 text-muted-foreground">
          Pending Refund Requests, oldest first. Approving one refunds the full
          amount paid and ends the Student's access. Decisions are final.
        </p>
      </div>

      {refundRequests.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <ReceiptText className="mx-auto mb-3 size-8 text-muted-foreground/50" />
            <p className="text-muted-foreground">No Pending Refund Requests.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    {COLUMNS.map((column) => (
                      <th
                        key={column}
                        className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground"
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {refundRequests.map((refundRequest) => (
                    <RefundRequestRow
                      key={refundRequest.id}
                      refundRequest={refundRequest}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Something went wrong";
  let message = "An unexpected error occurred while loading Refund Requests.";

  if (isRouteErrorResponse(error)) {
    if (error.status === 401) {
      title = "Sign in required";
    } else if (error.status === 403) {
      title = "Access denied";
    } else if (error.status === 409) {
      title = "Already decided";
    } else {
      title = `Error ${error.status}`;
    }
    message = typeof error.data === "string" ? error.data : error.statusText;
  }

  return (
    <div className="flex min-h-[50vh] items-center justify-center p-6">
      <div className="text-center">
        <AlertTriangle className="mx-auto mb-4 size-12 text-muted-foreground" />
        <h1 className="mb-2 text-2xl font-bold">{title}</h1>
        <p className="mb-6 text-muted-foreground">{message}</p>
        <div className="flex items-center justify-center gap-3">
          <Link to="/admin/refunds" reloadDocument>
            <Button>Back to Refund Requests</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
