import { EnumInstance } from "@/lib/enums/enum-instance.js";

// The categories a new ledger starts with, the user can change them later
export enum DefaultCategory {
  EATING_OUT = "Eating out",
  ENTERTAINMENT = "Entertainment",
  GROCERIES = "Groceries",
  HEALTH = "Health",
  HOUSING = "Housing",
  OTHER = "Other",
  SHOPPING = "Shopping",
  SUBSCRIPTIONS = "Subscriptions",
  TRANSPORT = "Transport",
  TRAVEL = "Travel",
  UTILITIES = "Utilities",
}

export const defaultCategory = new EnumInstance(DefaultCategory);
