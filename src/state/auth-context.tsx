import { createClient, type Session } from "@supabase/supabase-js";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { getErrorMessage } from "@/lib/errors";
import {
  readSavedAccounts,
  removeAccount,
  upsertAccount,
  writeSavedAccounts,
  type SavedAccount,
} from "@/lib/saved-accounts";
import { supabase } from "@/lib/supabase";

type SignUpInput = {
  name: string;
  location: string;
  email: string;
  password: string;
};

//every action returns an error message, or null when it worked
type AuthContextValue = {
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (input: SignUpInput) => Promise<string | null>;
  signOut: () => Promise<string | null>;
  savedAccounts: SavedAccount[];
  switchAccount: (userId: string) => Promise<string | null>;
  addAccount: (email: string, password: string) => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(() =>
    readSavedAccounts(),
  );

  function saveAccounts(list: SavedAccount[]) {
    writeSavedAccounts(list);
    setSavedAccounts(list);
  }

  useEffect(() => {
    //the first event gives the session saved on the phone, later ones follow sign in and sign out
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);

      //keep the newest refresh token of every account that signs in here
      if (newSession?.user.email) {
        const list = upsertAccount(readSavedAccounts(), {
          userId: newSession.user.id,
          email: newSession.user.email,
          refreshToken: newSession.refresh_token,
        });
        writeSavedAccounts(list);
        setSavedAccounts(list);
      }
    });

    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn(email: string, password: string) {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      return error ? getErrorMessage(error) : null;
    } catch (error) {
      return getErrorMessage(error);
    }
  }

  async function signUp(input: SignUpInput) {
    try {
      //name and location are saved as metadata, the database copies them into profiles
      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: { name: input.name.trim(), location: input.location.trim() },
        },
      });

      if (error) return getErrorMessage(error);

      if (!data.session) {
        return "Account created. Check your email to confirm it, then sign in.";
      }

      return null;
    } catch (error) {
      return getErrorMessage(error);
    }
  }

  async function switchAccount(userId: string) {
    const account = readSavedAccounts().find((item) => item.userId === userId);
    if (!account) return "That account is not saved on this phone.";

    try {
      //the current account is not signed out, so its saved token stays valid for switching back
      const { error } = await supabase.auth.refreshSession({
        refresh_token: account.refreshToken,
      });

      if (error) {
        saveAccounts(removeAccount(readSavedAccounts(), userId));
        return `${account.email} needs to sign in again. Use Add account.`;
      }

      return null;
    } catch (error) {
      return getErrorMessage(error);
    }
  }

  async function addAccount(email: string, password: string) {
    try {
      //a separate client signs in so the current account is kept, then its session is handed over
      const helper = createClient(
        process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
        process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
        { auth: { persistSession: false, autoRefreshToken: false, storageKey: "wear-again-add-account" } },
      );
      const { data, error } = await helper.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) return getErrorMessage(error);
      if (!data.session) return "Confirm that account's email first, then add it.";

      const result = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });

      return result.error ? getErrorMessage(result.error) : null;
    } catch (error) {
      return getErrorMessage(error);
    }
  }

  async function signOut() {
    try {
      //signing out ends the session on the server, so its saved token would no longer work
      if (session) saveAccounts(removeAccount(readSavedAccounts(), session.user.id));
      const { error } = await supabase.auth.signOut();
      return error ? getErrorMessage(error) : null;
    } catch (error) {
      return getErrorMessage(error);
    }
  }

  return (
    <AuthContext.Provider value={{
        session,
        loading,
        signIn,
        signUp,
        signOut,
        savedAccounts,
        switchAccount,
        addAccount,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return value;
}
