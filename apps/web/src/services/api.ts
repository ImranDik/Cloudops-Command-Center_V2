import { apiPost } from "../api/client";
import type { AppRole } from "../utils/roles";

export interface LoginResponse {
  access_token: string;
  user: {
    id: number;
    username: string;
    email: string;
    role: AppRole;
  };
}

export async function login(
  username: string,
  password: string
): Promise<LoginResponse> {
  return apiPost<LoginResponse>("/login", {
    username,
    password,
  });
}

export interface SignupResponse {
  message: string;
  user: {
    id: number;
    username: string;
    email: string;
    role: AppRole;
  };
}

export async function signup(
  username: string,
  email: string,
  password: string,
  role: AppRole,
): Promise<SignupResponse> {
  return apiPost<SignupResponse>("/signup", {
    username,
    email,
    password,
    role,
  });
}
