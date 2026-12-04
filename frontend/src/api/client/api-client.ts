const API_PREFIX = "/api";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(method: HttpMethod, path: string, status: number, body: unknown) {
    super(
      `${method} ${API_PREFIX}${path} failed with status ${String(status)}`,
    );
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  get serverMessage(): string | undefined {
    return isErrorBody(this.body) && typeof this.body.message === "string"
      ? this.body.message
      : undefined;
  }

  get fieldErrors(): Record<string, string> {
    if (!isErrorBody(this.body) || !Array.isArray(this.body.errors)) {
      return {};
    }

    const fieldErrors: Record<string, string> = {};

    for (const { property, constraints } of this.body.errors as FieldError[]) {
      const [message] = Object.values(constraints);

      if (message !== undefined) {
        fieldErrors[property] = message;
      }
    }

    return fieldErrors;
  }
}

interface FieldError {
  property: string;
  constraints: Record<string, string>;
}

function isErrorBody(
  body: unknown,
): body is { message?: unknown; errors?: unknown } {
  return typeof body === "object" && body !== null;
}

// Parsed JSON as unknown, or null for a 204, each service casts it
async function request(
  method: HttpMethod,
  path: string,
  body?: unknown,
): Promise<unknown> {
  const hasBody = body !== undefined;
  const response = await fetch(`${API_PREFIX}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
    },
    ...(hasBody ? { body: JSON.stringify(body) } : {}),
  });
  const responseBody: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(method, path, response.status, responseBody);
  }

  return responseBody;
}

const apiGet = (path: string) => request("GET", path);
const apiPost = (path: string, body: unknown) => request("POST", path, body);
const apiPut = (path: string, body: unknown) => request("PUT", path, body);
const apiPatch = (path: string, body: unknown) => request("PATCH", path, body);
const apiDelete = (path: string) => request("DELETE", path);

export const apiClient = {
  get: apiGet,
  post: apiPost,
  put: apiPut,
  patch: apiPatch,
  delete: apiDelete,
};
