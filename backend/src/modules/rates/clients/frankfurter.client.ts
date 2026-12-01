import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";

const FRANKFURTER_URL = "https://api.frankfurter.dev/v2";
const TIMEOUT_MS = 10_000;
const NO_RATE_STATUS = 404;

export interface FetchedRate {
  rate: string;
  date: string;
}

@Injectable()
export class FrankfurterClient {
  async fetchRate(
    base: string,
    quote: string,
    date: string,
  ): Promise<FetchedRate> {
    const url = `${FRANKFURTER_URL}/rate/${base}/${quote}?date=${date}`;
    let response: Response;

    try {
      response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch {
      throw unavailable();
    }

    if (response.status === NO_RATE_STATUS) {
      throw new UnprocessableEntityException(
        `No exchange rate from ${base} to ${quote} exists for ${date}.`,
      );
    }

    if (!response.ok) {
      throw unavailable();
    }

    const body = (await response.json()) as { rate?: unknown; date?: unknown };

    if (
      typeof body.rate !== "number" ||
      body.rate <= 0 ||
      typeof body.date !== "string"
    ) {
      throw unavailable();
    }

    return { rate: toDecimalString(body.rate), date: body.date };
  }
}

function unavailable(): ServiceUnavailableException {
  return new ServiceUnavailableException(
    "Exchange rates are unavailable right now. Try again later.",
  );
}

// JavaScript prints very small numbers in exponent form ("7.3e-7"), but the
// money module needs plain decimal digits ("0.00000073"). Expanding the printed
// digits keeps the published value exactly without float rounding.
function toDecimalString(value: number): string {
  const text = String(value);
  const match = /^(\d+)(?:\.(\d+))?e([+-]\d+)$/.exec(text);

  if (match === null) {
    return text;
  }

  const [, whole = "", fraction = "", exponent = "0"] = match;
  const digits = whole + fraction;
  const point = whole.length + Number(exponent);

  if (point <= 0) {
    return `0.${"0".repeat(-point)}${digits}`;
  }

  if (point >= digits.length) {
    return digits + "0".repeat(point - digits.length);
  }

  return `${digits.slice(0, point)}.${digits.slice(point)}`;
}
