import { plainToInstance } from "class-transformer";
import { IsInt, Max, Min, validateSync } from "class-validator";

export class EnvironmentVariables {
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;
}

// Runs once at startup, and stops the app when a variable is invalid
export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const env = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(env);

  if (errors.length > 0) {
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );

    throw new Error(
      `Invalid environment variables:\n- ${messages.join("\n- ")}`,
    );
  }

  return env;
}
