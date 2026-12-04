import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import mongoose from "mongoose";

export interface ClearDbOptions {
  dropCollections?: boolean;
  silent?: boolean;
}

/**
 * Connects to MongoDB (if not already connected) and clears all collections.
 * Preserves indexes by default using deleteMany({}), or drops collections when
 * dropCollections is true.
 */
export async function clearDatabase(options: ClearDbOptions = {}): Promise<Record<string, number>> {
  const { dropCollections = false, silent = false } = options;
  const shouldDisconnect = mongoose.connection.readyState === 0;

  if (shouldDisconnect) {
    const MONGODB_URI = process.env.MONGODB_URI;
    if (!MONGODB_URI) {
      throw new Error("Please define the MONGODB_URI environment variable in .env.local");
    }
    await mongoose.connect(MONGODB_URI, { bufferCommands: false });
  }

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection is not initialized");
  }

  const collections = await db.listCollections().toArray();
  const summary: Record<string, number> = {};

  for (const col of collections) {
    if (col.name.startsWith("system.")) continue;

    if (dropCollections) {
      const count = await db.collection(col.name).countDocuments();
      await db.collection(col.name).drop();
      summary[col.name] = count;
      if (!silent) {
        console.log(`Dropped collection "${col.name}" (${count} documents)`);
      }
    } else {
      const res = await db.collection(col.name).deleteMany({});
      summary[col.name] = res.deletedCount;
      if (!silent) {
        console.log(`Cleared collection "${col.name}" (${res.deletedCount} documents removed)`);
      }
    }
  }

  if (shouldDisconnect) {
    await mongoose.disconnect();
  }

  return summary;
}

const isDirectRun =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.replace(/\\/g, "/").endsWith("src/scripts/clear-db.ts");

if (isDirectRun) {
  const dropCollections = process.argv.includes("--drop");
  clearDatabase({ dropCollections })
    .then((summary) => {
      const totalRemoved = Object.values(summary).reduce((acc, n) => acc + n, 0);
      console.log(
        `\nDatabase clear complete: ${Object.keys(summary).length} collections processed, ${totalRemoved} total documents removed.`
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error("Clear DB failed:", err);
      process.exit(1);
    });
}
