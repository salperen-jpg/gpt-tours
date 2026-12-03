import OpenAI from "openai";

export type ChatMessage = {
  content: string | null;
  role: "user" | "assistant";
};

export type CityCountryParam = {
  city: string;
  country: string;
};

type Tour = {
  city: string;
  country: string;
  title: string;
  description: string;
  stops: string[];
  stopNames: string[];
};

type AITourResponse = {
  tour: Tour | null;
};

type AITourResponseWithToken = AITourResponse & { total_tokens: number };

let openai: OpenAI | undefined;

const getOpenAI = (): OpenAI => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured");
  openai ??= new OpenAI({ apiKey });
  return openai;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.every(
    (item) => typeof item === "string" && item.trim().length > 0,
  );

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isTour = (value: unknown): value is Tour => {
  if (!isRecord(value)) return false;

  return (
    isNonEmptyString(value.city) &&
    isNonEmptyString(value.country) &&
    isNonEmptyString(value.title) &&
    isNonEmptyString(value.description) &&
    isStringArray(value.stops) &&
    value.stops.length === 3 &&
    isStringArray(value.stopNames) &&
    value.stopNames.length === 3
  );
};

export const chatResponse = async (
  chatMessages: ChatMessage[],
): Promise<ChatMessage & { total_tokens: number }> => {
  const completion = await getOpenAI().chat.completions.create({
    messages: [
      { role: "system", content: "You are a helpful assistant." },
      ...(chatMessages as OpenAI.Chat.Completions.ChatCompletionMessageParam[]),
    ],
    model: "gpt-6-luna",
    temperature: 1,
    max_completion_tokens: 100,
  });
  if (completion.usage?.total_tokens === undefined) {
    throw new Error("OpenAI response did not include token usage");
  }
  return {
    content: completion.choices[0].message.content,
    role: completion.choices[0].message.role,
    total_tokens: completion.usage.total_tokens,
  };
};

export const generateTour = async ({
  city,
  country,
}: CityCountryParam): Promise<AITourResponseWithToken> => {
  const tourPrompt = `Find a exact ${city} in this exact ${country}.
If ${city} and ${country} exist, create a list of things couples or families can do in this ${city},${country}. 
Once you have a list, create a one-day tour. Response should be in the following JSON format: 
{
  "tour": {
    "city": "${city}",
    "country": "${country}",
    "title": "title of the tour",
    "description": "short description of the city and tour",
    "stops": ["stop name , some information", "stop name , some information","stop name ,some information"],
    "stopNames":["city,stop name","city,stop name", "city,stop name"]
  }
}
"stops" property should include only three stops with strings.
If you can't find info on exact ${city}, or ${city} does not exist, or it's population is less than 1, or it is not located in the following ${country},   return { "tour": null }, with no additional characters. Be sure that JSON format is correct!`;
  const completion = await getOpenAI().chat.completions.create({
    messages: [
      { role: "system", content: "You will be my guide in my next journey!" },
      { role: "user", content: tourPrompt },
    ],
    model: "gpt-6-luna",
    temperature: 1,
  });
  const content = completion.choices[0].message.content;
  if (completion.usage?.total_tokens === undefined) {
    throw new Error("OpenAI response did not include token usage");
  }
  const total_tokens = completion.usage.total_tokens;
  if (!content) return { tour: null, total_tokens };

  let parsedResponse: unknown;
  try {
    parsedResponse = JSON.parse(content);
  } catch {
    return { tour: null, total_tokens };
  }
  if (!isRecord(parsedResponse) || !("tour" in parsedResponse)) {
    return { tour: null, total_tokens };
  }
  if (parsedResponse.tour === null) return { tour: null, total_tokens };
  if (!isTour(parsedResponse.tour)) {
    return { tour: null, total_tokens };
  }
  return {
    tour: parsedResponse.tour,
    total_tokens,
  };
};
