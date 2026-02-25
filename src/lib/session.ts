
import { SessionOptions } from 'iron-session';

export interface SessionData {
  isAdmin: boolean;
  createdAt?: number;
  lastActivity?: number;
}

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET as string,
  cookieName: 'beer-review-session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    // No maxAge => session cookie (clears on browser close)
  },
};
