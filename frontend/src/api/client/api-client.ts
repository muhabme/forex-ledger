const API_PREFIX = "/api";

type HttpMethod = "GET" | "PUT";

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
}

// Parsed JSON as unknown, each service casts it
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
const apiPut = (path: string, body: unknown) => request("PUT", path, body);

export const apiClient = {
  get: apiGet,
  put: apiPut,
};
