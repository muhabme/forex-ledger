import { randomUUID } from "node:crypto";

// Runs before each e2e test file. Test files run in parallel, so each gets its
// own database and never sees another file's data. MONGODB_URI must be set
// before AppModule is imported, because ConfigModule validates it at import time.
process.env.MONGODB_URI = `${process.env.MONGODB_SERVER_URI ?? ""}forexledger-test-${randomUUID()}`;
