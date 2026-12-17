import type { ApiError, ErrorCode } from "@/types/shipment";

/** Thrown by the data-access layer. `message` is the API error message. */
export class ApiClientError extends Error {
  readonly code: ErrorCode;
  readonly fields?: Record<string, string>;

  constructor(code: ErrorCode, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.fields = fields;
  }

  static fromBody(body: ApiError): ApiClientError {
    return new ApiClientError(body.error.code, body.error.message, body.error.fields);
  }
}
