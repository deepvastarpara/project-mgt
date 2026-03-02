// import type { Request, Response, NextFunction } from "express";
// import jwt from "jsonwebtoken";
// import { config } from "../config/app.config.js";
// import { UnauthorizedException } from "../utils/appError.js";

// export const authenticate = (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ) => {
//   const token =
//     req.cookies?.accessToken ||
//     req.headers.authorization?.split(" ")[1];

//   if (!token) {
//     throw new UnauthorizedException("Unauthorized");
//   }

//   try {
//     const decoded = jwt.verify(token, config.JWT_SECRET);
//     (req as any).user = decoded;
//     next();
//   } catch {
//     throw new UnauthorizedException("Invalid token");
//   }
// };

import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt.js";

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {

  const token =
    req.cookies.accessToken ||
    req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const decoded = verifyAccessToken(token);
    (req as any).user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};