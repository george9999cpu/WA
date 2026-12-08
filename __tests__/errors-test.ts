import { getErrorMessage } from "../src/lib/errors";

describe("getErrorMessage", () => {
  test("a wrong password gets a clear message", () => {
    expect(getErrorMessage({ message: "Invalid login credentials" })).toBe(
      "Wrong email or password.",
    );
  });

  test("a lost connection is explained", () => {
    expect(getErrorMessage(new TypeError("Network request failed"))).toBe(
      "No connection. Check your internet and try again.",
    );
  });

  test("a duplicate request (unique index, code 23505) is explained", () => {
    expect(getErrorMessage({ code: "23505", message: "duplicate key value" })).toBe(
      "You already sent a request for this listing.",
    );
  });

  test("a row level security block (code 42501) is explained", () => {
    expect(getErrorMessage({ code: "42501", message: "new row violates row-level security policy" })).toBe(
      "You are not allowed to do this.",
    );
  });

  test("an unknown error keeps its own message", () => {
    expect(getErrorMessage(new Error("This listing was changed by someone else."))).toBe(
      "This listing was changed by someone else.",
    );
  });

  test("an empty error still gives a message", () => {
    expect(getErrorMessage(null)).toBe("Something went wrong. Please try again.");
  });
});
