import { BadRequestError } from "../errors/customErrors.js";
import Token from "../models/tokenModel.js";

const MINIMUM_TOKEN_BALANCE = 300;

export const requireMinimumTokenBalance = async (userId: string) => {
  const token = await Token.findOne({ tokenOwner: userId });
  if (
    !token ||
    token.tokenAmount == null ||
    token.tokenAmount < MINIMUM_TOKEN_BALANCE
  ) {
    throw new BadRequestError("not enough tokens");
  }
};

export const deductTokenAmount = async (
  userId: string,
  usedTokens: number,
): Promise<number> => {
  if (!Number.isInteger(usedTokens) || usedTokens <= 0) {
    throw new BadRequestError("invalid token usage");
  }

  const token = await Token.findOneAndUpdate(
    { tokenOwner: userId, tokenAmount: { $gte: usedTokens } },
    { $inc: { tokenAmount: -usedTokens } },
    { new: true },
  );
  if (!token || token.tokenAmount == null) {
    throw new BadRequestError("not enough tokens");
  }

  return token.tokenAmount;
};
