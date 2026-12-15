import { http } from "./client";
import type { Note, NoteRequest } from "./types";

export const notesApi = {
  list: (workspaceId: number, signal?: AbortSignal) => http.get<Note[]>(`/api/notes/workspace/${workspaceId}`, undefined, signal),
  get: (id: number, signal?: AbortSignal) => http.get<Note>(`/api/notes/${id}`, undefined, signal),
  create: (workspaceId: number, body: NoteRequest) => http.post<Note>("/api/notes", body, { workspaceId }),
  update: (id: number, body: NoteRequest) => http.put<Note>(`/api/notes/${id}`, body),
  remove: (id: number) => http.del(`/api/notes/${id}`),
};
