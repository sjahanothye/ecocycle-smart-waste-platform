import type { Request, Response, NextFunction } from 'express';
import { createLocalJWKSet, jwtVerify, type JSONWebKeySet } from 'jose';
import { auth } from '../lib/auth.js';
import { env } from '../config/env.js';
import { User, type UserRole } from '../models/User.js';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string;
  role: UserRole;
  isActive: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

async function verifyBetterAuthJwt(token: string) {
  const jwksResponse = await auth.api.getJwks();
  const jwks: JSONWebKeySet = {
    keys: jwksResponse.keys as unknown as JSONWebKeySet['keys'],
  };
  const localJwks = createLocalJWKSet(jwks);

  const { payload } = await jwtVerify(token, localJwks, {
    issuer: env.betterAuthUrl,
    audience: env.betterAuthUrl,
  });

  return payload;
}

export async function authenticateJWT(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: Missing Bearer token',
      });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: Empty token',
      });
      return;
    }

    const payload = await verifyBetterAuthJwt(token);
    const userId = (payload.id as string) || payload.sub;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: Invalid token payload',
      });
      return;
    }

    const dbUser = await User.findById(userId).lean();
    if (!dbUser) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: User account not found',
      });
      return;
    }

    if (dbUser.isActive === false) {
      res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact Admin.',
      });
      return;
    }

    req.user = {
      id: dbUser._id.toString(),
      name: dbUser.name,
      email: dbUser.email,
      phone: dbUser.phone || '',
      image: dbUser.image || '',
      role: (dbUser.role as UserRole) || 'customer',
      isActive: true,
    };

    next();
  } catch (err) {
    console.error('JWT Verification Error:', err);
    res.status(401).json({
      success: false,
      message: 'Unauthorized: Invalid or expired token',
    });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized: Authentication required',
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to access this resource',
      });
      return;
    }

    next();
  };
}
