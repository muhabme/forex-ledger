import { MongoMemoryServer } from "mongodb-memory-server";

declare global {
  var mongoServer: MongoMemoryServer | undefined;
}

// Runs once before all e2e tests: one in-memory MongoDB server for every test
// file. Each file then picks its own database on it (see isolate-database.ts).
export default async function globalSetup(): Promise<void> {
  globalThis.mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_SERVER_URI = globalThis.mongoServer.getUri();
}
