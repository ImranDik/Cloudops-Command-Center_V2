import { apiPost } from "../api/client";

export interface LoginResponse {
  access_token: string;
  user: {
    id: number;
    username: string;
    email: string;
    role: string;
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
    role: string;
  };
}

export async function signup(
  username: string,
  email: string,
  password: string
): Promise<SignupResponse> {
  return apiPost<SignupResponse>("/signup", {
    username,
    email,
    password,
  });
}