import { Router } from "express";
import { chatResponse, createQuery } from "../controllers/queriesController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import {
  chatValidator,
  queryValidator,
} from "../middlewares/validatorMiddleware.js";

const router = Router();

router.post("/", queryValidator, createQuery);
// temp controller
router.post("/chat", authMiddleware, chatValidator, chatResponse);

export default router;
