import { mongo } from "mongoose";

const DUPLICATE_KEY = 11000;

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    error instanceof mongo.MongoServerError && error.code === DUPLICATE_KEY
  );
}
