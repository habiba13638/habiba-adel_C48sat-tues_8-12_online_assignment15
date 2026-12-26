import { Request, Response, Router } from "express";
import authService from "./auth.service.js";
import { responseFormatter } from "../../Middlewares/response-formatter.middleware.js";

const authController = Router();

authController.get("/health", (req: Request, res: Response) => {
  const result = authService.healthCheck();
  res.json(result);
});

authController.post(
  "/signUp",
  responseFormatter(async (req: Request) => {
    const result = await authService.signUp(req.body);
    return { message: "Created Successfully", data: result, statusCode: 201 };
  })
);

authController.post(
  "/verifyEmail",
  responseFormatter(async (req: Request) => {
    const result = await authService.verifyEmail(req.body);
    return { message: "Email verified successfully", statusCode: 200, data: result };
  })
);

authController.post(
  "/login",
  responseFormatter(async (req: Request) => {
    const result = await authService.login(req.body);
    return { message: "SignIn success", statusCode: 200, data: result };
  })
);

authController.post(
  "/google",
  responseFormatter(async (req: Request) => {
    const result = await authService.googleSignIn(req.body);
    return { message: "Google sign-in successful", statusCode: 200, data: result };
  })
);

authController.post(
  "/refreshToken",
  responseFormatter(async (req: Request) => {
    const result = await authService.refreshToken(req.body);
    return { message: "Token refreshed successfully", statusCode: 200, data: result };
  })
);

authController.post(
  "/logout",
  responseFormatter(async (req: Request) => {
    const result = await authService.logout(req.body, req.headers.authorization);
    return { message: "Logged out successfully", statusCode: 200, data: result };
  })
);

authController.post(
  "/forgotPassword",
  responseFormatter(async (req: Request) => {
    const result = await authService.forgotPassword(req.body);
    return { message: "Reset OTP sent successfully", statusCode: 200, data: result };
  })
);

authController.post(
  "/resetPassword",
  responseFormatter(async (req: Request) => {
    const result = await authService.resetPassword(req.body);
    return { message: "Password reset successfully", statusCode: 200, data: result };
  })
);

export default authController;