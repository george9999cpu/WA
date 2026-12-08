export type AuthField = "name" | "location" | "email" | "password" | "confirm";

export type AuthFormError = {
  field: AuthField;
  message: string;
};

export const PASSWORD_MIN_LENGTH = 6;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(email: string): AuthFormError | null {
  if (!email.trim()) {
    return { field: "email", message: "Enter your email." };
  }

  if (!emailPattern.test(email.trim())) {
    return { field: "email", message: "Enter a valid email, like name@example.com." };
  }

  return null;
}

export function validateSignIn(email: string, password: string): AuthFormError | null {
  const emailError = validateEmail(email);
  if (emailError) return emailError;

  if (!password) {
    return { field: "password", message: "Enter your password." };
  }

  return null;
}

type SignUpValues = {
  name: string;
  location: string;
  email: string;
  password: string;
  confirm: string;
};

export function validateSignUp(values: SignUpValues): AuthFormError | null {
  if (!values.name.trim()) {
    return { field: "name", message: "Enter your name." };
  }

  if (!values.location.trim()) {
    return { field: "location", message: "Enter your city." };
  }

  const emailError = validateEmail(values.email);
  if (emailError) return emailError;

  //supabase rejects passwords shorter than 6 characters
  if (values.password.length < PASSWORD_MIN_LENGTH) {
    return {
      field: "password",
      message: `Use at least ${PASSWORD_MIN_LENGTH} characters for your password.`,
    };
  }

  if (values.password !== values.confirm) {
    return { field: "confirm", message: "The passwords do not match." };
  }

  return null;
}
