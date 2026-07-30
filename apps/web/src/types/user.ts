import type { AppRole } from "../utils/roles";

export interface User {
  id: number;
  username: string;
  email: string;
  role: AppRole;
}
