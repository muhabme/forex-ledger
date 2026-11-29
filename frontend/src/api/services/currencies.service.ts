import { apiClient } from "@/api/client/api-client.ts";

export interface Currency {
  code: string;
  name: string;
  decimals: number;
}

export async function fetchCurrencies(): Promise<Currency[]> {
  return (await apiClient.get("/currencies")) as Currency[];
}
