import { type Request, type Response, type NextFunction } from "express";
import { AppError } from "./app-error";
import { logger } from "./logger";

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new AppError("Route not found", 404, { method: req.method, path: req.path }));
};

export const errorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): Response => {
  if (error instanceof AppError) {
    logger.warn("Handled application error", {
      method: req.method,
      path: req.path,
      input: req.body,
      error: error.message,
      details: error.details,
      statusCode: error.statusCode,
    });

    return res.status(error.statusCode).json({
      message: error.message,
      details: error.details,
    });
  }

  const message = error instanceof Error ? error.message : "Unknown server error";
  const stack = error instanceof Error ? error.stack : undefined;

  logger.error("Unhandled error", {
    method: req.method,
    path: req.path,
    input: req.body,
    error: message,
    stack,
  });

  return res.status(500).json({
    message: "Internal server error",
  });
};
