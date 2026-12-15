import { http } from "./client";
import type { UserResponse } from "./types";

export const usersApi = {
  me: (signal?: AbortSignal) => http.get<UserResponse>("/api/users/me", undefined, signal),
};
