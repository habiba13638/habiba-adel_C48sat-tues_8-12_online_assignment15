import { NextFunction, Request, Response } from "express";
import HttpError from "../common/utils/errors/app.errors.js";

const globalErrorHandler = (
  err: HttpError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
    errorDetails: err,
  });
};

export default globalErrorHandler;