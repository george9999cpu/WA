import type { User } from "@/data/users";
import { supabase } from "@/lib/supabase";

type ProfileRow = {
  id: string;
  name: string;
  location: string;
  bio: string;
  avatar_url: string | null;
};

function toUser(row: ProfileRow): User {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    bio: row.bio,
    avatarUrl: row.avatar_url,
  };
}

//other users' names and cities are shown on listings and requests
export async function fetchProfiles() {
  const { data, error } = await supabase.from("profiles").select("*");

  if (error) throw error;
  return (data as ProfileRow[]).map(toUser);
}

export async function updateProfileRow(
  userId: string,
  input: Pick<User, "name" | "location" | "bio" | "avatarUrl">,
) {
  const { error } = await supabase
    .from("profiles")
    .update({
      name: input.name.trim(),
      location: input.location.trim(),
      bio: input.bio.trim(),
      avatar_url: input.avatarUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) throw error;
}
