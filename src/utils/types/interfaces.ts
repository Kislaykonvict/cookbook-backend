import { User } from "@prisma/client";

export interface JwtPayload {
  sub: string;
  username: string;
  email: string;
}

export interface LoginResponse {
  accessToken: string;
  user: Omit<User, 'password'>;
}
