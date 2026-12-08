import { useMemo } from "react";

import { useApp } from "@/state/app-context";
import { findMutualMatches, findNearMisses } from "./match-rules";

//recomputed whenever realtime reloads listings, requests or wishes, so a new jacket shows up by itself
export function useSwapMatches() {
  const { state } = useApp();

  return useMemo(() => {
    const input = {
      userId: state.currentUserId,
      listings: state.listings,
      requests: state.requests,
      myWishes: state.wishes,
      swapWants: state.swapWants,
      users: state.users,
      areas: state.areas,
    };

    const matches = findMutualMatches(input);

    return {
      matches,
      //matches nobody has acted on yet, for the badge and the Browse banner
      newMatches: matches.filter((match) => !match.openRequest),
      nearMisses: findNearMisses(input),
    };
  }, [state.currentUserId, state.listings, state.requests, state.wishes, state.swapWants, state.users, state.areas]);
}
