import { customFetch } from "./customAxios";

export const generateImage = async ({
  query,
  per_page = 1,
}: {
  query: string;
  per_page?: number;
}): Promise<string | string[] | null> => {
  try {
    const { data } = await customFetch.post<string | string[] | null>(
      "/tours/images",
      { query, per_page },
    );
    return data;
  } catch {
    return null;
  }
};
