import { mongo } from "mongoose";

const DUPLICATE_KEY = 11000;

/** Whether a write failed because a unique index already holds the value. */
export function isDuplicateKeyError(error: unknown): boolean {
  return (
    error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY
  );
}
