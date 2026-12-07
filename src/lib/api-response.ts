import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class AppError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status = 400, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.details = details;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ ok: false, error: message, details }, { status });
}

/**
 * Normalizes thrown errors from Route Handlers into consistent JSON responses.
 */
export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return fail(error.message, error.status, error.details);
  }
  if (error instanceof ZodError) {
    return fail("Validation failed", 422, error.flatten().fieldErrors);
  }
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: number }).code;
    if (code === 11000) {
      return fail("Duplicate record already exists", 409);
    }
    if (code === 8000) {
      return fail(
        "Database storage limit reached (MongoDB Atlas collection quota). Free unused collections and retry.",
        503
      );
    }
  }
  if (error instanceof Error && error.name === "CastError") {
    return fail("Invalid identifier format", 400);
  }
  if (
    error instanceof Error &&
    (error.name === "MongooseServerSelectionError" ||
      error.name === "MongoNetworkError" ||
      error.name === "MongoServerSelectionError")
  ) {
    return fail(
      "Database connection failed. Please check your MongoDB Atlas IP whitelist or MONGODB_URI.",
      503
    );
  }

  console.error("[API Error]", error);
  return fail("Internal server error", 500);
}
