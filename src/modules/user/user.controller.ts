import { Router } from "express";
import userService from "./user.service.js";
import { responseFormatter } from "../../Middlewares/response-formatter.middleware.js";
import { authMiddleware, AuthRequest } from "../../Middlewares/auth.middleware.js";

const userController = Router();

userController.get("/health", (_req, res) => {
  res.json(userService.healthCheck());
});

userController.get(
  "/me",
  authMiddleware,
  responseFormatter(async (req: AuthRequest) => {
    const data = await userService.getMyProfile(req.user!.id);
    return { message: "Profile retrieved successfully", statusCode: 200, data };
  })
);

userController.patch(
  "/profile",
  authMiddleware,
  responseFormatter(async (req: AuthRequest) => {
    const data = await userService.updateProfile(req.user!.id, req.body);
    return { message: "Profile updated successfully", statusCode: 200, data };
  })
);

userController.get(
  "/search",
  authMiddleware,
  responseFormatter(async (req: AuthRequest) => {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const data = await userService.searchUsers(q, req.user!.id);
    return { message: "Users searched successfully", statusCode: 200, data };
  })
);

userController.get(
  "/suggestions",
  authMiddleware,
  responseFormatter(async (req: AuthRequest) => {
    const data = await userService.getSuggestions(req.user!.id);
    return { message: "Suggestions retrieved successfully", statusCode: 200, data };
  })
);

userController.post(
  "/:id/follow",
  authMiddleware,
  responseFormatter(async (req: AuthRequest) => {
    const targetId = String(req.params.id);
    const data = await userService.toggleFollow(req.user!.id, targetId);
    return { message: data.message, statusCode: 200, data };
  })
);

userController.get(
  "/:id",
  authMiddleware,
  responseFormatter(async (req: AuthRequest) => {
    const targetId = String(req.params.id);
    const data = await userService.getUserById(targetId, req.user!.id);
    return { message: "User fetched successfully", statusCode: 200, data };
  })
);


export default userController;