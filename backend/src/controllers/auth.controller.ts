import type { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware.js";
import { config } from "../config/app.config.js";
import { registerSchema } from "../validation/auth.validation.js";
import { HTTPSTATUS } from "../config/http.config.js";
import { registerUserService, verifyUserService } from "../services/auth.service.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../utils/jwt.js";
import RefreshTokenModel from "../models/refresh-token.model.js";
import type { CookieOptions } from "express";


// 🔧 FIXED TYPE-SAFE COOKIE OPTIONS
const getCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: config.NODE_ENV === "production",
  sameSite:
    config.NODE_ENV === "production"
      ? ("none" as const)
      : ("lax" as const),
});

// export const googleLoginCallback = asyncHandler(
//   async (req: Request, res: Response) => {
//     const currentWorkspace = (req.user as { currentWorkspace?: string } | undefined)?.currentWorkspace;

//     if (!currentWorkspace) {
//       return res.redirect(
//         `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=failure`
//       );
//     }

//     return res.redirect(
//       `${config.FRONTEND_ORIGIN}/workspace/${currentWorkspace}`
//     );
//   }
// );

export const googleLoginCallback = asyncHandler(
  async (req: Request, res: Response) => {

    const user: any = req.user;

    if (!user?.currentWorkspace) {
      return res.redirect(
        `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=failure`
      );
    }

    const payload = {
      userId: user._id.toString(),
      workspaceId: user.currentWorkspace.toString(),
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await RefreshTokenModel.create({
      userId: user._id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const cookieOptions = getCookieOptions();
    
    res.cookie("accessToken", accessToken, cookieOptions);
    res.cookie("refreshToken", refreshToken, cookieOptions);

    return res.redirect(
      `${config.FRONTEND_ORIGIN}/workspace/${user.currentWorkspace}`
    );
  }
);


export const registerUserController = asyncHandler(
  async (req: Request, res: Response) => {

    const result = registerSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json(result.error.issues);
    }

    await registerUserService(result.data);

    return res.status(HTTPSTATUS.CREATED).json({
      message: "User created successfully",
    });
  }
);

// export const registerUserController = asyncHandler(
//   async (req: Request, res: Response) => {
//     const body = registerSchema.parse({
//       ...req.body,
//     });

//     await registerUserService(body);

//     return res.status(HTTPSTATUS.CREATED).json({
//       message: "User created successfully",
//     });
//   }
// );

// export const loginController = asyncHandler(
//   async (req: Request, res: Response, next: NextFunction) => {
//     passport.authenticate(
//       "local",
//       (
//         err: Error | null,
//         user: Express.User | false,
//         info: { message: string } | undefined
//       ) => {
//         if (err) {
//           return next(err);
//         }

//         if (!user) {
//           return res.status(HTTPSTATUS.UNAUTHORIZED).json({
//             message: info?.message || "Invalid email or password",
//           });
//         }

//         req.logIn(user, (err) => {
//           if (err) {
//             return next(err);
//           }

//           return res.status(HTTPSTATUS.OK).json({
//             message: "Logged in successfully",
//             user,
//           });
//         });
//       }
//     )(req, res, next);
//   }
// );

// export const loginController = asyncHandler(
//   async (req: Request, res: Response) => {
//     const { email, password } = req.body;

//     const user = await verifyUserService({ email, password });

//     const payload = {
//       userId: user._id,
//       currentWorkspace: user.currentWorkspace,
//     };

//     const accessToken = generateAccessToken(payload);
//     const refreshToken = generateRefreshToken(payload);

//     res.cookie("accessToken", accessToken, {
//       httpOnly: true,
//       secure: config.NODE_ENV === "production",
//       sameSite: "lax",
//     });

//     res.cookie("refreshToken", refreshToken, {
//       httpOnly: true,
//       secure: config.NODE_ENV === "production",
//       sameSite: "lax",
//     });

//     return res.status(HTTPSTATUS.OK).json({
//       message: "Logged in successfully",
//       user,
//     });
//   }
// );


export const loginController = asyncHandler(
  async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const user = await verifyUserService({ email, password });

    const payload = {
      userId: user._id.toString(),
      workspaceId: user.currentWorkspace?.toString(),
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await RefreshTokenModel.create({
      userId: user._id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const cookieOptions = getCookieOptions();
    
    res.cookie("accessToken", accessToken, cookieOptions);
    res.cookie("refreshToken", refreshToken, cookieOptions);

    return res.status(200).json({
      message: "Logged in successfully",
      user,
    });
  }
);



// export const logOutController = asyncHandler(
//   async (req: Request, res: Response) => {
//     req.logout((err) => {
//       if (err) {
//         console.error("Logout error:", err);
//         return res
//           .status(HTTPSTATUS.INTERNAL_SERVER_ERROR)
//           .json({ error: "Failed to log out" });
//       }
//     });

//     // req.session = null;
//     return res
//       .status(HTTPSTATUS.OK)
//       .json({ message: "Logged out successfully" });
//   }
// );


export const logOutController = asyncHandler(
  async (req: Request, res: Response) => {
    const token = req.cookies.refreshToken;

    if (token) {
      await RefreshTokenModel.deleteOne({ token });
    }

    const cookieOptions = getCookieOptions();

    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);

    return res.status(200).json({ message: "Logged out successfully" });
  }
);


export const refreshTokenController = asyncHandler(
  async (req: Request, res: Response) => {

    const token = req.cookies.refreshToken;

    if (!token) {
      return res.status(401).json({ message: "No refresh token" });
    }

    const stored = await RefreshTokenModel.findOne({ token });
    if (!stored) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    const decoded: any = verifyRefreshToken(token);

    await RefreshTokenModel.deleteOne({ token });

    const payload = {
      userId: decoded.userId,
      workspaceId: decoded.workspaceId,
    };

    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);

    await RefreshTokenModel.create({
      userId: decoded.userId,
      token: newRefreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const cookieOptions = getCookieOptions();
    
    res.cookie("accessToken", newAccessToken, cookieOptions);
    res.cookie("refreshToken", newRefreshToken, cookieOptions);

    return res.status(200).json({ message: "Token refreshed" });
  }
);