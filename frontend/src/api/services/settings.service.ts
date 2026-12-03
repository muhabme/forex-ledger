import { apiClient } from "@/api/client/api-client.ts";

export interface Settings {
  homeCurrency: string | null;
}

export interface UpdateSettingsRequest {
  homeCurrency: string;
}

export async function fetchSettings(): Promise<Settings> {
  return (await apiClient.get("/settings")) as Settings;
}

export async function updateSettings(
  request: UpdateSettingsRequest,
): Promise<Settings> {
  return (await apiClient.put("/settings", request)) as Settings;
}
