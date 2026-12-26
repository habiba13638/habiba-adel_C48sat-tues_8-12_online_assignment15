import express from "express";
import { envConfig } from "./config/env.config.js";
import authController from "./modules/auth/auth.controller.js";
import userController from "./modules/user/user.controller.js";
import { redisConnection } from "./common/clients/redis.client.js";
import dbConnection from "./DB/db.connection.js";
import globalErrorHandler from "./Middlewares/global-error-handler.middleware.js";

const app: express.Application = express();

function InitializeGlobalMiddlewares(app: express.Application) {
  app.use(express.json());
}

function InitializeControllers(app: express.Application) {
  app.get("/", (req, res) => {
    res.json({ message: "Hello You are in the Social App API" });
  });

  app.use("/auth", authController);
  app.use("/user", userController);

  app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
  });

  app.use(globalErrorHandler);
}

InitializeGlobalMiddlewares(app);
InitializeControllers(app);

dbConnection();
redisConnection();

const port = envConfig.app.port;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});