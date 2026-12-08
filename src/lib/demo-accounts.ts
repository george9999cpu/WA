//test accounts for demos, read from .env so no password is ever committed
//format: Name|email|password;Name|email|password
export type DemoAccount = { name: string; email: string; password: string };

export function parseDemoAccounts(text: string | undefined): DemoAccount[] {
  if (!text) return [];

  return text
    .split(";")
    .map((entry) => entry.split("|").map((part) => part.trim()))
    .filter((parts) => parts.length === 3 && parts.every(Boolean))
    .map(([name, email, password]) => ({ name, email, password }));
}

export const demoAccounts = parseDemoAccounts(process.env.EXPO_PUBLIC_DEMO_ACCOUNTS);
