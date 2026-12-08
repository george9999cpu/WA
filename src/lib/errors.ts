type ErrorLike = {
  code?: string;
  message?: string;
};

//true when the request never reached the server or the answer never came back
export function isConnectionError(error: unknown) {
  const message = (error as ErrorLike | undefined)?.message ?? "";
  return (
    message.includes("Network request failed") ||
    message.includes("Failed to fetch") ||
    message.includes("network error") ||
    message.includes("Load failed")
  );
}

//turns supabase and network errors into messages a user can act on
export function getErrorMessage(error: unknown): string {
  if (!error) return "Something went wrong. Please try again.";

  const { code, message = "" } = error as ErrorLike;

  if (isConnectionError(error)) {
    return "No connection. Check your internet and try again.";
  }

  if (message === "Invalid login credentials") {
    return "Wrong email or password.";
  }

  if (message.includes("User already registered")) {
    return "An account with this email already exists. Sign in instead.";
  }

  if (message.includes("Email not confirmed")) {
    return "Confirm your email first, using the link we sent you.";
  }

  //postgres error codes
  if (code === "23505") return "You already sent a request for this listing.";
  if (code === "23514") return "Some details are not valid. Check the form and try again.";
  if (code === "42501") return "You are not allowed to do this.";
  if (code === "PGRST116") return "This item no longer exists.";

  return message || "Something went wrong. Please try again.";
}
