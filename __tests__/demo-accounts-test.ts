import { parseDemoAccounts } from "../src/lib/demo-accounts";

describe("demo accounts from .env", () => {
  it("reads name, email and password for each account", () => {
    expect(parseDemoAccounts("George|g@x.com|pass one; Ahmed|a@x.com|p:2,3")).toEqual([
      { name: "George", email: "g@x.com", password: "pass one" },
      { name: "Ahmed", email: "a@x.com", password: "p:2,3" },
    ]);
  });

  it("shows nothing when the variable is missing or broken", () => {
    expect(parseDemoAccounts(undefined)).toEqual([]);
    expect(parseDemoAccounts("George|g@x.com")).toEqual([]);
  });
});
