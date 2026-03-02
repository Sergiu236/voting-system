import cors from "cors";
import express from "express";
import { proofRouter } from "./routes/proof.routes";
import { errorHandler, notFoundHandler } from "./utils/error-handler";
import { logger } from "./utils/logger";

const app = express();
const port = Number(process.env.PORT ?? 4000);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  })
);
app.use(express.json());

app.use((req, _res, next) => {
  logger.info("Incoming request", {
    method: req.method,
    path: req.path,
    query: req.query,
  });
  next();
});

app.use("/", proofRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(port, () => {
  logger.info("Merkle proof backend started", { port });
});
