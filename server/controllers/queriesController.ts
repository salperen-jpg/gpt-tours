import { RequestHandler } from "express";
import Query from "../models/queriesModel.js";
import { StatusCodes } from "http-status-codes";
import {
  ChatMessage,
  chatResponse as getChatResponse,
} from "../utils/openai.js";
import { CustomRequestWithUser } from "./authController.js";
import {
  deductTokenAmount,
  requireMinimumTokenBalance,
} from "../utils/token.js";

export const createQuery: RequestHandler = async (req, res) => {
  await Query.create(req.body);
  res.status(StatusCodes.CREATED).json({ msg: "Query created successfully!" });
};

export const chatResponse: RequestHandler = async (req, res) => {
  const { messages } = req.body as { messages: ChatMessage[] };
  const userId = (req as CustomRequestWithUser).user.userId;
  await requireMinimumTokenBalance(userId);
  const response = await getChatResponse(messages);
  const tokenAmount = await deductTokenAmount(userId, response.total_tokens);
  res.status(StatusCodes.OK).json({
    content: response.content,
    role: response.role,
    tokenAmount,
  });
};
