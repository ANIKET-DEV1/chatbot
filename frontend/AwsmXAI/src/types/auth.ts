export interface LoginInput {
  username: string;
  password: string;
}

export interface RegisterInput {
  username: string;
  email: string;
  password: string;
  confirm_password: string;
}

export interface UserResponse {
  id?: string;
  username: string;
  email: string;
  created_at?: string;
}

export interface LoginResponse {
  token: string;
}