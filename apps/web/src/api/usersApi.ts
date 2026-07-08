import { apiDelete, apiGet, apiPost, apiPut } from "./client";

export interface User {
  id: number;
  username: string;
  email: string;
  role: string;
  created_at?: string;
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  role: string;
}

export interface UpdateUserInput {
  username: string;
  email: string;
  role: string;
  password?: string;
}

export function getUsers() {
  return apiGet<User[]>("/users");
}

export function createUser(user: CreateUserInput) {
  return apiPost<User>("/users", user);
}

export function updateUser(id: number, user: UpdateUserInput) {
  return apiPut<User>(`/users/${id}`, user);
}

export function deleteUser(id: number) {
  return apiDelete(`/users/${id}`);
}