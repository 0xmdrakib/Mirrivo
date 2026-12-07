import { z } from "zod";
import { reconcilePayment } from "@/lib/payments";
import { requireApiUser } from "@/lib/session-api";
import { apiError } from "@/lib/utils";

export async function GET(
  request: Request,
  context: RouteContext<"/api/payments/[id]">,
) {
  try {
    const session = await requireApiUser(request);
    const { id } = await context.params;
    const force = new URL(request.url).searchParams.get("check") === "1";
    return Response.json({ ok: true, ...(await reconcilePayment(z.uuid().parse(id), { userId: session.user.id, force })) });
  } catch (error) {
    return apiError(error);
  }
}
