import { useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { clearAuthTokenGetter, setAuthTokenGetter } from "@/lib/authToken";
import { useLayoutEffect, useRef } from "react";

const ClerkTokenSync = () => {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const queryClient = useQueryClient();
  const lastUserId = useRef<string | null | undefined>(undefined);

  // Another user (or none): drop everything cached for the last one, so a new
  // account never sees the previous one's keys, GitHub or tasks, however it
  // signed out.
  useLayoutEffect(() => {
    if (!isLoaded) return;
    const current = userId ?? null;
    if (lastUserId.current !== undefined && lastUserId.current !== current) queryClient.clear();
    lastUserId.current = current;
  }, [isLoaded, userId, queryClient]);

  useLayoutEffect(() => {
    setAuthTokenGetter(async () => {
      if (!isSignedIn) return null;
      return getToken();
    });

    return () => {
      clearAuthTokenGetter();
    };
  }, [getToken, isSignedIn]);

  return null;
};

export default ClerkTokenSync;
