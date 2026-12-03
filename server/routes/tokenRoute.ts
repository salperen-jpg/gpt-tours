import { Router } from "express";
import {
  createTokenInstance,
  getCurrentUserTokenAmount,
} from "../controllers/tokenController.js";

const router = Router();

router
  .route("/")
  .post(createTokenInstance)
  .get(getCurrentUserTokenAmount);

export default router;
