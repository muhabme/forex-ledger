import { MongoMemoryServer } from "mongodb-memory-server";

declare global {
  var mongoServer: MongoMemoryServer | undefined;
}

// One in-memory MongoDB shared by all e2e files
export default async function globalSetup(): Promise<void> {
  globalThis.mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = globalThis.mongoServer.getUri("forexledger-test");
}
