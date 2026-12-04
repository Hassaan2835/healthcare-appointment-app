// Day 26: unit tests for the Day 18 shared API error handling —
// the { error, details? } shape every route answers with.
import { describe, expect, it, vi } from "vitest";
import {
  ApiError,
  errorResponse,
  handleApiError,
  parseJsonBody,
  validationError,
} from "./api-errors";

describe("ApiError", () => {
  it("carries its status, message and optional field details", () => {
    const error = new ApiError(404, "Doctor not found.", [
      { field: "id", message: "No such doctor." },
    ]);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("ApiError");
    expect(error.status).toBe(404);
    expect(error.message).toBe("Doctor not found.");
    expect(error.details).toEqual([{ field: "id", message: "No such doctor." }]);
  });

  it("defaults details to null", () => {
    expect(new ApiError(401, "You must be logged in.").details).toBeNull();
  });
});

describe("validationError", () => {
  it("builds a 400 from field errors, first error first", () => {
    const error = validationError([
      { field: "email", message: "Please enter a valid email address." },
      { field: "password", message: "Password must be at least 6 characters long." },
    ]);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.message).toBe("Please enter a valid email address.");
    expect(error.details).toHaveLength(2);
  });

  it("falls back to a generic message when there are no errors", () => {
    expect(validationError([]).message).toBe(
      "Please check your input and try again."
    );
    expect(validationError(null).message).toBe(
      "Please check your input and try again."
    );
  });
});

describe("errorResponse and handleApiError", () => {
  it("answers an ApiError with its own status and message", async () => {
    const response = errorResponse(new ApiError(409, "Already booked."));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Already booked." });
  });

  it("includes field details when the error carries them", async () => {
    const response = errorResponse(
      new ApiError(400, "Please enter a valid email address.", [
        { field: "email", message: "Please enter a valid email address." },
      ])
    );
    expect(await response.json()).toEqual({
      error: "Please enter a valid email address.",
      details: [{ field: "email", message: "Please enter a valid email address." }],
    });
  });

  it("passes ApiErrors through handleApiError untouched", async () => {
    const response = handleApiError(
      new ApiError(404, "Not found."),
      "Something went wrong."
    );
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found." });
  });

  it("hides unexpected errors behind the fallback message and status", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = handleApiError(new Error("db exploded"), "Please try again.");
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Please try again." });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("uses a custom fallback status when the route asks for one", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = handleApiError(
      new Error("db down"),
      "Service unavailable right now.",
      503
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "Service unavailable right now.",
    });
    spy.mockRestore();
  });
});

describe("parseJsonBody", () => {
  it("returns the parsed body", async () => {
    const request = { json: async () => ({ doctorId: "doc-1" }) };
    await expect(parseJsonBody(request)).resolves.toEqual({ doctorId: "doc-1" });
  });

  it("turns a malformed body into a 400 ApiError, not a 500", async () => {
    const request = {
      json: async () => {
        throw new SyntaxError("Unexpected token");
      },
    };
    let caught;
    try {
      await parseJsonBody(request);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(ApiError);
    expect(caught.status).toBe(400);
    expect(caught.message).toBe("Invalid request body.");
  });
});
