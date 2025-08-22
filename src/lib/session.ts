
import { SessionOptions } from 'iron-session';

export interface SessionData {
  isAdmin: boolean;
}

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET as string,
  cookieName: 'beer-review-session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  },
};
