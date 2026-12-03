import { createClient } from "pexels";

let pexelsClient: ReturnType<typeof createClient> | undefined;

const getPexelsClient = () => {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) throw new Error("PEXELS_API_KEY is not configured");
  pexelsClient ??= createClient(apiKey);
  return pexelsClient;
};

export const generateImage = async ({
  query,
  per_page = 1,
}: {
  query: string;
  per_page?: number;
}): Promise<string | string[] | null> => {
  const response = await getPexelsClient().photos.search({ query, per_page });
  if ("error" in response) {
    throw new Error(`Pexels search failed: ${response.error}`);
  }

  return per_page === 1
    ? response.photos[0]?.src.original ?? null
    : response.photos.map((photo) => photo.src.original);
};
