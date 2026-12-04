import { connectDB } from "@/lib/db";
import { ok, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    await connectDB();
    return ok({ status: "healthy", timestamp: new Date().toISOString() });
  } catch (error) {
    return handleApiError(error);
  }
}
