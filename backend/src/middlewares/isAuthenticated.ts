import type { NextFunction, Request, Response } from "express";
import { UnauthorizedException } from "../utils/appError.js";
import { verifyAccessToken } from "../utils/jwt.js";
import UserModel from "../models/user.model.js";
import type { UserDocument } from "../models/user.model.js";

const isAuthenticated = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.cookies.accessToken;

    if (!token) {
      throw new UnauthorizedException("No access token provided.");
    }

    const decoded = verifyAccessToken(token) as {
      userId: string;
      workspaceId?: string;
    };

    const user = await UserModel.findById(decoded.userId);

    if (!user) {
      throw new UnauthorizedException("User not found.");
    }

    req.user = user as UserDocument; // ✅ important

    next();
  } catch (error) {
    throw new UnauthorizedException("Invalid or expired token.");
  }
};

export default isAuthenticated;