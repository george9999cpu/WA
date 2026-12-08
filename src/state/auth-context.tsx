import type { Session } from "@supabase/supabase-js";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { getErrorMessage } from "@/lib/errors";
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
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    //the first event gives the session saved on the phone, later ones follow sign in and sign out
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);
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

  async function signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      return error ? getErrorMessage(error) : null;
    } catch (error) {
      return getErrorMessage(error);
    }
  }

  return (
    <AuthContext.Provider value={{ session, loading, signIn, signUp, signOut }}>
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
