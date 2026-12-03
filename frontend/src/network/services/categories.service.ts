import { apiClient } from "@/network/client/api-client.ts";

export interface Category {
  id: string;
  name: string;
}

export async function fetchCategories(): Promise<Category[]> {
  return (await apiClient.get("/categories")) as Category[];
}
