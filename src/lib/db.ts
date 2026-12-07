import mongoose from "mongoose";
import { ensureDefaultAdmin } from "@/lib/bootstrap-admin";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.mongooseCache ?? { conn: null, promise: null };
globalThis.mongooseCache = cached;

/**
 * Establishes and caches a singleton Mongoose connection to MongoDB.
 */
export async function connectDB(): Promise<typeof mongoose> {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    throw new Error("Please define the MONGODB_URI environment variable in .env.local");
  }

  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  await ensureDefaultAdmin();
  return cached.conn;
}

/**
 * Runs `work` inside a MongoDB transaction when supported (replica set / Atlas),
 * and falls back to non-session execution on standalone local MongoDB instances.
 */
export async function runInTransaction<T>(
  work: (session: mongoose.ClientSession | null) => Promise<T>
): Promise<T> {
  const dbSession = await mongoose.startSession();
  try {
    let result!: T;
    await dbSession.withTransaction(async () => {
      result = await work(dbSession);
    });
    return result;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: number }).code
        : undefined;
    if (
      code === 20 ||
      msg.includes("Transaction numbers are only allowed on a replica set")
    ) {
      return await work(null);
    }
    throw err;
  } finally {
    await dbSession.endSession();
  }
}
