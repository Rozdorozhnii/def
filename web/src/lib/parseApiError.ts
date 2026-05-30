type NestErrorBody = {
  message?: string | string[];
  error?: string;
  statusCode?: number;
};

// Reads a non-ok Response and returns a user-friendly error message. Handles
// the NestJS error shapes — { message: string } for most exceptions and
// { message: string[] } for class-validator BadRequestException — and falls
// back gracefully when the body is empty or not JSON (network errors, 204).
export async function parseApiError(
  res: Response,
  fallback = "Something went wrong",
): Promise<string> {
  try {
    const body = (await res.json()) as NestErrorBody;
    if (Array.isArray(body.message)) {
      return body.message.join(". ") || fallback;
    }
    if (typeof body.message === "string" && body.message.length > 0) {
      return body.message;
    }
    return fallback;
  } catch {
    return fallback;
  }
}
