//accounts that signed in on this phone, so testers can switch without typing a password again
//only the refresh token is kept, in the same on-device storage that already holds the session
export type SavedAccount = {
  userId: string;
  email: string;
  refreshToken: string;
};

const STORAGE_KEY = "wear-again-saved-accounts";

export function upsertAccount(list: SavedAccount[], account: SavedAccount) {
  return [account, ...list.filter((item) => item.userId !== account.userId)];
}

export function removeAccount(list: SavedAccount[], userId: string) {
  return list.filter((item) => item.userId !== userId);
}

export function parseAccounts(text: string | null): SavedAccount[] {
  if (!text) return [];

  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value)) return [];

    return value.filter(
      (item): item is SavedAccount =>
        typeof item?.userId === "string" &&
        typeof item?.email === "string" &&
        typeof item?.refreshToken === "string",
    );
  } catch {
    return [];
  }
}

function storage() {
  return typeof localStorage === "undefined" ? null : localStorage;
}

export function readSavedAccounts() {
  return parseAccounts(storage()?.getItem(STORAGE_KEY) ?? null);
}

export function writeSavedAccounts(list: SavedAccount[]) {
  storage()?.setItem(STORAGE_KEY, JSON.stringify(list));
}
