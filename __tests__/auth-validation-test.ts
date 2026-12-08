import { validateSignIn, validateSignUp } from "../src/features/auth/auth-validation";

const validSignUp = {
  name: "Mariam",
  location: "Cairo",
  email: "mariam@example.com",
  password: "secret123",
  confirm: "secret123",
};

describe("validateSignIn", () => {
  test("a valid email and password pass", () => {
    expect(validateSignIn("mariam@example.com", "secret123")).toBeNull();
  });

  test("an empty email is reported on the email field", () => {
    expect(validateSignIn("", "secret123")).toEqual({
      field: "email",
      message: "Enter your email.",
    });
  });

  test("an email without a domain is rejected", () => {
    expect(validateSignIn("mariam@", "secret123")?.field).toBe("email");
  });

  test("an empty password is rejected", () => {
    expect(validateSignIn("mariam@example.com", "")).toEqual({
      field: "password",
      message: "Enter your password.",
    });
  });
});

describe("validateSignUp", () => {
  test("a complete form passes", () => {
    expect(validateSignUp(validSignUp)).toBeNull();
  });

  test("the name is required", () => {
    expect(validateSignUp({ ...validSignUp, name: " " })?.field).toBe("name");
  });

  test("the city is required", () => {
    expect(validateSignUp({ ...validSignUp, location: "" })?.field).toBe("location");
  });

  test("a password shorter than 6 characters is rejected", () => {
    const result = validateSignUp({ ...validSignUp, password: "abc", confirm: "abc" });
    expect(result).toEqual({
      field: "password",
      message: "Use at least 6 characters for your password.",
    });
  });

  test("the two passwords must match", () => {
    expect(validateSignUp({ ...validSignUp, confirm: "secret124" })).toEqual({
      field: "confirm",
      message: "The passwords do not match.",
    });
  });
});
