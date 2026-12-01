import { MongoMemoryServer } from "mongodb-memory-server";

declare global {
  var mongoServer: MongoMemoryServer | undefined;
}

// One in-memory MongoDB for every e2e file, see isolate-database.ts
export default async function globalSetup(): Promise<void> {
  globalThis.mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_SERVER_URI = globalThis.mongoServer.getUri();
}
