import { router } from "expo-router";
import { FlatList, View } from "react-native";

import { ChoiceGroup } from "@/components/ui/choice-group";
import { Notice } from "@/components/ui/notice";
import { useApp } from "@/state/app-context";
import { getPickupStage } from "../pickup/pickup-rules";
import { RequestCard } from "./request-card";
import { isOnHold } from "./request-rules";

const MY_REQUESTS = "My requests";
const INCOMING_REQUESTS = "Incoming requests";

export default function RequestsScreen() {
  return <RequestsList incoming={false} />;
}

export function IncomingRequestsScreen() {
  return <RequestsList incoming />;
}

function RequestsList({ incoming }: { incoming: boolean }) {
  const { state, refresh } = useApp();
  const view = incoming ? INCOMING_REQUESTS : MY_REQUESTS;

  function listingOf(id: string | undefined) {
    return state.listings.find((item) => item.id === id);
  }

  const myRequests = state.requests.filter(
    (request) => request.requesterId === state.currentUserId,
  );

  //incoming requests are the requests for listings owned by the current user
  const incomingRequests = state.requests.filter(
    (request) => listingOf(request.listingId)?.ownerId === state.currentUserId,
  );

  const data = incoming ? incomingRequests : myRequests;

  function changeView(value: string) {
    if (value === view) return;

    if (!incoming) {
      router.push("/incoming-requests");
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/requests");
    }
  }

  function nameOf(userId: string | undefined) {
    return state.users.find((user) => user.id === userId)?.name ?? "Unknown";
  }

  return (
    <View className="flex-1 bg-green-50 p-4">
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        refreshing={state.loading}
        onRefresh={() => refresh()}
        ListHeaderComponent={
          <View className="mb-4">
            <ChoiceGroup
              label="Requests"
              options={[MY_REQUESTS, INCOMING_REQUESTS]}
              value={view}
              onChange={changeView}
            />
          </View>
        }
        renderItem={({ item }) => {
          const listing = listingOf(item.listingId);
          const stage = getPickupStage(item, state.meetups, state.currentUserId);

          return (
            <RequestCard
              request={item}
              listing={listing}
              offeredListing={listingOf(item.offeredListingId)}
              viewerIsOwner={incoming}
              onHold={isOnHold(item, state.listings)}
              pickupTurn={stage.kind === "answer"}
              otherPersonLabel={
                incoming ? `from ${nameOf(item.requesterId)}` : `to ${nameOf(listing?.ownerId)}`
              }
            />
          );
        }}
        ListEmptyComponent={
          incoming ? (
            <Notice
              title="No requests for your listings yet"
              message="Save what you are looking for in your wishlist. Swap matches show up on Browse."
              actionLabel="Open my wishlist"
              onAction={() => router.push("/wishlist")}
            />
          ) : (
            <Notice
              title="You have not sent any requests yet"
              message="Browse listings or open the map to find something nearby."
              actionLabel="Browse listings"
              onAction={() => router.push("/")}
            />
          )
        }
      />
    </View>
  );
}
