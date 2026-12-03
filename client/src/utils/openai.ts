import { customFetch } from "./customAxios";
import { ChatMessage, TourResponse } from "./types";

export type TokenWithMessage = ChatMessage & { tokenAmount: number };

export const chatResponse = async (
  chatMessages: ChatMessage[],
): Promise<TokenWithMessage> => {
  const { data } = await customFetch.post<TokenWithMessage>(
    "/queries/chat",
    { messages: chatMessages },
  );
  return data;
};

export type CityCountryParam = {
  city: string;
  country: string;
};

export type TourCreationResponse = {
  tour: TourResponse;
  tokenAmount: number;
};

export const createNewTour = async ({
  city,
  country,
}: CityCountryParam): Promise<TourCreationResponse> => {
  const { data } = await customFetch.post<TourCreationResponse>(
    "/tours",
    { city, country },
  );
  return data;
};
