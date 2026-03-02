import { Router } from "express";
import passport from "passport";
import { config } from "../config/app.config.js";
import {
  googleLoginCallback,
  loginController,
  logOutController,
  registerUserController,
  refreshTokenController,
} from "../controllers/auth.controller.js";

const failedUrl = `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=failure`;

const authRoutes = Router();

authRoutes.post("/register", registerUserController);
authRoutes.post("/login", loginController);

authRoutes.post("/logout", logOutController);
authRoutes.post("/refresh", refreshTokenController);

// authRoutes.get(
//   "/google",
//   passport.authenticate("google", {
//     scope: ["profile", "email"],
//   })
// );

// authRoutes.get(
//   "/google/callback",
//   passport.authenticate("google", {
//     failureRedirect: failedUrl,
//   }),
//   googleLoginCallback
// );

authRoutes.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  })
);

authRoutes.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: failedUrl,
    session: false,
  }),
  googleLoginCallback
);

export default authRoutes;
