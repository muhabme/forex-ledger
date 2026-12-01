import { randomUUID } from "node:crypto";

// Files run in parallel, so each gets its own database. MONGODB_URI has to be
// set before AppModule is imported
process.env.MONGODB_URI = `${process.env.MONGODB_SERVER_URI ?? ""}forexledger-test-${randomUUID()}`;
