import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import passport from "passport";

import { config } from "./config/app.config.js";
import connectDatabase from "./config/database.config.js";
import { HTTPSTATUS } from "./config/http.config.js";
import { errorHandler } from "./middlewares/errorHandler.middleware.js";
import { asyncHandler } from "./middlewares/asyncHandler.middleware.js";
import { BadRequestException } from "./utils/appError.js";
import { ErrorCodeEnum } from "./enums/error-code.enum.js";

import "./config/passport.config.js";

import authRoutes from "./routes/auth.route.js";
import userRoutes from "./routes/user.route.js";
import isAuthenticated from "./middlewares/isAuthenticated.js";
import workspaceRoutes from "./routes/workspace.route.js";
import memberRoutes from "./routes/member.route.js";
import projectRoutes from "./routes/project.route.js";
import taskRoutes from "./routes/task.route.js";

const app = express();
const BASE_PATH = config.BASE_PATH;

/* ========================
   GLOBAL MIDDLEWARES
======================== */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(
  cors({
    origin: config.FRONTEND_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(passport.initialize());

/* ========================
   HEALTH CHECK
======================== */
app.get("/", (req: Request, res: Response) => {
  return res.status(200).json({
    status: "success",
    message: "API is running",
    environment: config.NODE_ENV,
  });
});

/* ========================
   ROUTES
======================== */
app.use(`${BASE_PATH}/auth`, authRoutes);
app.use(`${BASE_PATH}/user`, isAuthenticated, userRoutes);
app.use(`${BASE_PATH}/workspace`, isAuthenticated, workspaceRoutes);
app.use(`${BASE_PATH}/member`, isAuthenticated, memberRoutes);
app.use(`${BASE_PATH}/project`, isAuthenticated, projectRoutes);
app.use(`${BASE_PATH}/task`, isAuthenticated, taskRoutes);

/* ========================
   ERROR HANDLER
======================== */
app.use(errorHandler);

/* ========================
   START SERVER
======================== */
const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(config.PORT, () => {
      console.log(
        `Server running on port ${config.PORT} in ${config.NODE_ENV}`
      );
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();


// app.use(
//   session({
//     name: "session",
//     keys: [config.SESSION_SECRET],
//     maxAge: 24 * 60 * 60 * 1000,
//     secure: config.NODE_ENV === "production",
//     httpOnly: true,
//     sameSite: "lax",
//   })
// );
// i add this code

// app.use((req: any, res, next) => {
//   if (req.session && !req.session.regenerate) {
//     req.session.regenerate = function (cb: Function) {
//       cb();
//     };
//   }

//   if (req.session && !req.session.save) {
//     req.session.save = function (cb: Function) {
//       cb();
//     };
//   }

//   next();
// });
// end of code

// app.use(passport.session());
