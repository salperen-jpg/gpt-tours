import { StatusCodes } from "http-status-codes";
import Token from "../models/tokenModel.js";
import { RequestHandler } from "express";
import { CustomRequest, CustomRequestWithUser } from "./authController.js";

export const createTokenInstance: RequestHandler = async (req, res, next) => {
  await Token.create({
    tokenOwner: (req as CustomRequest).userTokenId,
    tokenAmount: process.env.INITIAL_TOKEN_AMOUNT,
  });
  next();
};

export const getCurrentUserTokenAmount: RequestHandler = async (req, res) => {
  const currentUserToken = await Token.findOne({
    tokenOwner: (req as CustomRequestWithUser).user.userId,
  });
  if (currentUserToken) {
    const { tokenAmount } = currentUserToken;
    res.status(StatusCodes.OK).json({
      tokenAmount,
    });
  }
};
