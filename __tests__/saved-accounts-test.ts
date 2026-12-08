import { parseAccounts, removeAccount, upsertAccount } from "../src/lib/saved-accounts";

const george = { userId: "g", email: "george@example.com", refreshToken: "t1" };
const nour = { userId: "n", email: "nour@example.com", refreshToken: "t2" };

describe("saved accounts", () => {
  it("keeps one entry per account with the newest token first", () => {
    const list = upsertAccount(upsertAccount([george], nour), { ...george, refreshToken: "t3" });
    expect(list).toEqual([{ ...george, refreshToken: "t3" }, nour]);
  });

  it("removes an account", () => {
    expect(removeAccount([george, nour], "g")).toEqual([nour]);
  });

  it("ignores broken or unexpected stored text", () => {
    expect(parseAccounts(null)).toEqual([]);
    expect(parseAccounts("not json")).toEqual([]);
    expect(parseAccounts(JSON.stringify([george, { userId: 1 }]))).toEqual([george]);
  });
});
