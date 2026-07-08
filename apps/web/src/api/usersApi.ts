import { apiDelete, apiGet, apiPost, apiPut } from "./client";

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

export function getUsers() {
  return apiGet<User[]>("/users");
}

export function createUser(user: Omit<User, "id">) {
  return apiPost<User>("/users", user);
}

export function updateUser(id: number, user: Omit<User, "id">) {
  return apiPut<User>(`/users/${id}`, user);
}

export function deleteUser(id: number) {
  return apiDelete(`/users/${id}`);
}