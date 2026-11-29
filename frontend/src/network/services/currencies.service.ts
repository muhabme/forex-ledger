import { apiClient } from "@/network/client/api-client.ts";

export interface Currency {
  code: string;
  name: string;
  /** Digits after the decimal point. */
  decimals: number;
}

export async function fetchCurrencies(): Promise<Currency[]> {
  return (await apiClient.get("/currencies")) as Currency[];
}
