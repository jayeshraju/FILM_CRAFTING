import jwt, { Secret } from 'jsonwebtoken';
import { config } from '../config/index.js';

export const generateToken = (userId: string, email: string): string => {
  const secret: Secret = config.jwtSecret as Secret;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const options: any = {
    expiresIn: config.jwtExpire,
  };
  return jwt.sign({ id: userId, email }, secret, options);
};

export const verifyToken = (token: string) => {
  try {
    const secret: Secret = config.jwtSecret as Secret;
    return jwt.verify(token, secret);
  } catch (error) {
    return null;
  }
};

export const decodeToken = (token: string) => {
  return jwt.decode(token);
};
