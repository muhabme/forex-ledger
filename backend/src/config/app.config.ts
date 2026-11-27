import { registerAs } from "@nestjs/config";

export interface AppConfig {
  port: number;
}

// validateEnv() has already checked process.env and filled in the defaults
export const appConfig = registerAs("app", (): AppConfig => ({
  port: Number(process.env.PORT),
}));
