import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import HttpError from "../common/utils/errors/app.errors.js";

export interface AuthRequest extends Request {
  user?: { id: string; role?: string };
}

export const authMiddleware = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new HttpError("Unauthorized", 401);
    }

    const token = authHeader.split(" ")[1];
    const secret =
      process.env.JWT_ACCESS_SECRET ||
      process.env.ACCESS_TOKEN_SECRET ||
      process.env.JWT_SECRET;

    if (!secret) {
      throw new HttpError("JWT secret is not configured", 500);
    }

    const decoded = jwt.verify(token, secret) as {
      id?: string;
      _id?: string;
      userId?: string;
      role?: string;
    };

    const userId = decoded.id || decoded._id || decoded.userId;
    if (!userId) {
      throw new HttpError("Invalid token payload", 401);
    }

    req.user = { id: userId, role: decoded.role };
    next();
  } catch (error) {
    next(
      error instanceof HttpError
        ? error
        : new HttpError("Invalid or expired token", 401)
    );
  }
};