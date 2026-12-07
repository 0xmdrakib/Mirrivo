import { z } from "zod";
import { checkDesktopSession } from "@/lib/license-service";
import { ApiError, apiError } from "@/lib/utils";

const bodySchema = z.object({ token: z.string().min(20).max(4096) });

export async function POST(request: Request) {
  try {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new ApiError("BAD_TOKEN", "An activation token is required.", 401);
    await checkDesktopSession(body.data.token);
    return Response.json({ valid: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiError(error);
  }
}
