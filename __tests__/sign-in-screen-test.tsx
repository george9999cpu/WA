import { render, screen, userEvent } from "@testing-library/react-native";

import SignInScreen from "../src/features/auth/sign-in-screen";

//the real provider talks to supabase, so the test gives the screen a fake signIn
const mockSignIn = jest.fn();

jest.mock("../src/state/auth-context", () => ({
  useAuth: () => ({ signIn: mockSignIn }),
}));

jest.mock("expo-router", () => {
  const { Text } = require("react-native");
  return { Link: ({ children }: { children: string }) => <Text>{children}</Text> };
});

beforeEach(() => {
  mockSignIn.mockReset();
});

describe("SignInScreen", () => {
  test("shows a validation error and does not call supabase for an empty form", async () => {
    const user = userEvent.setup();
    await render(<SignInScreen />);

    await user.press(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByText("Enter your email.")).toBeOnTheScreen();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  test("shows the message from supabase when the password is wrong", async () => {
    mockSignIn.mockResolvedValue("Wrong email or password.");
    const user = userEvent.setup();
    await render(<SignInScreen />);

    await user.type(screen.getByLabelText("Email"), "mariam@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.press(screen.getByRole("button", { name: "Sign in" }));

    expect(mockSignIn).toHaveBeenCalledWith("mariam@example.com", "wrong-password");
    expect(await screen.findByText("Wrong email or password.")).toBeOnTheScreen();
  });
});
