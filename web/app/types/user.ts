export interface User {
  id: number;
  email: string;
  first_name: string | null;
  last_name: string | null;
  created_at: string;
}

export interface UserResponse {
  id: number;
  email: string;
  first_name: string | null;
  last_name: string | null;
  created_at: string;
}

export interface UserUpdate {
  first_name?: string;
  last_name?: string;
}
