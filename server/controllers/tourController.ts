import Tour from "../models/tourModel.js";
import { StatusCodes } from "http-status-codes";
import { RequestHandler } from "express";
import { CustomRequestWithUser } from "./authController.js";
import { ParsedQs } from "qs";
import { BadRequestError } from "../errors/customErrors.js";
import { generateTour } from "../utils/openai.js";
import { generateImage as searchPexels } from "../utils/pexels.js";
import {
  deductTokenAmount,
  requireMinimumTokenBalance,
} from "../utils/token.js";

interface NominatimResponse {
  lat: string;
  lon: string;
}

const convertToLatitudeAndLongitude = async (
  stopNames: string[],
): Promise<number[][]> => {
  const locations: number[][] = [];

  for (const [index, stopName] of stopNames.entries()) {
    if (index > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          stopName,
        )}&format=json`,
        { headers: { "User-Agent": "gpt-tours/1.0" } },
      );
      if (!response.ok) {
        console.error(
          `Nominatim lookup failed for "${stopName}" with status ${response.status}`,
        );
        locations.push([0, 0]);
        continue;
      }

      const results = (await response.json()) as NominatimResponse[];
      const latitude = Number(results[0]?.lat);
      const longitude = Number(results[0]?.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        console.warn(`Nominatim returned no coordinates for "${stopName}"`);
        locations.push([0, 0]);
        continue;
      }

      locations.push([latitude, longitude]);
    } catch (error) {
      console.error(`Nominatim lookup failed for "${stopName}"`, error);
      locations.push([0, 0]);
    }
  }

  return locations;
};

interface QueryParams {
  createdBy: string;
  $or?: Array<{
    [key: string]: { $regex: string | string[]; $options: string };
  }>;
}

// GET TOURS
const getAllTours: RequestHandler = async (req, res) => {
  // start with query params;
  // const { title, city, country, sort } = req.query;
  const { title, city, country, sort } = req.query as {
    title?: string | string[];
    city?: string | string[];
    country?: string | string[];
    sort?: string;
  };

  const queryParamsObject: QueryParams = {
    createdBy: (req as CustomRequestWithUser).user.userId,
  };
  // if city  passed
  if (title) {
    queryParamsObject.$or = [
      {
        title: { $regex: title, $options: "i" },
      },
    ];
  }
  if (city) {
    queryParamsObject.$or = [
      {
        city: { $regex: city, $options: "i" },
      },
    ];
  }
  // if country passed
  if (country) {
    queryParamsObject.$or = [
      {
        country: { $regex: country, $options: "i" },
      },
    ];
  }
  // sorting
  const sortOptions: { [key: string]: string } = {
    "a-z": "title",
    "z-a": "-title",
    newest: "-createdAt",
    oldest: "createdAt",
  };

  // pagination
  const page = Number(req.query.page) || 1;
  // tours per page
  const limit = 9;
  const skip = (page - 1) * limit;

  const tours = await Tour.find(queryParamsObject)
    .sort(sortOptions[sort ?? "a-z"])
    .skip(skip)
    .limit(limit);

  const numOfTours = await Tour.countDocuments(queryParamsObject);

  const totalPageNumber = Math.ceil(numOfTours / limit);

  // const toursNumber=

  res
    .status(StatusCodes.OK)
    .json({ numOfTours, currentPage: page, totalPageNumber, tours });
};

// POST TOUR
const createTour: RequestHandler = async (req, res) => {
  const { city, country } = req.body as { city: string; country: string };
  const userId = (req as CustomRequestWithUser).user.userId;
  await requireMinimumTokenBalance(userId);
  const imageResult = await searchPexels({ query: `${city}, ${country}` });
  const image = Array.isArray(imageResult) ? imageResult[0] ?? null : imageResult;
  if (!image) {
    throw new Error("Pexels returned no image for the tour cover");
  }
  const generatedTour = await generateTour({ city, country });
  if (!generatedTour.tour) {
    throw new BadRequestError("tour could not be generated");
  }
  const locations = await convertToLatitudeAndLongitude(
    generatedTour.tour.stopNames,
  );
  const tour = await Tour.create({
    ...generatedTour.tour,
    image,
    locations,
    createdBy: userId,
  });
  let tokenAmount: number;
  try {
    tokenAmount = await deductTokenAmount(userId, generatedTour.total_tokens);
  } catch (error) {
    await Tour.findByIdAndDelete(tour._id);
    throw error;
  }
  res.status(StatusCodes.CREATED).json({
    tour,
    tokenAmount,
  });
};

export const generateImage: RequestHandler = async (req, res) => {
  const { query, per_page } = req.body as {
    query: string;
    per_page?: number;
  };
  const response = await searchPexels({ query, per_page });
  res.status(StatusCodes.OK).json(response);
};

// GET TOUR
const getTour: RequestHandler = async (req, res) => {
  const tour = await Tour.findById(req.params.id);
  res.status(StatusCodes.OK).json({ tour });
};

// UPDATE TOUR
const updateTour: RequestHandler = async (req, res) => {
  const newTourBody = req.body;
  await Tour.findByIdAndUpdate(req.params.id, newTourBody, {
    new: true,
  });
  res.status(StatusCodes.OK).json({ msg: "Updated successfully!" });
};

// DELETE TOUR
const deleteTour: RequestHandler = async (req, res) => {
  await Tour.findByIdAndDelete(req.params.id);
  res.status(StatusCodes.OK).json({ msg: "Deleted successfully!" });
};

export const getTourByCityAndCountry: RequestHandler = async (req, res) => {
  let { city, country } = req.params;

  const tour = await Tour.findOne({
    city,
    country,
    createdBy: (req as CustomRequestWithUser).user.userId,
  });

  if (tour) {
    res.status(StatusCodes.OK).json({ tour });
    return;
  }
  res.status(StatusCodes.OK).json({ tour: null });
};

export { getAllTours, createTour, getTour, updateTour, deleteTour };
