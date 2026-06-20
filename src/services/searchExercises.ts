  // use RapidAPI to search for exercises by name or keywords

import "dotenv/config";

const BASE_URL =
  "https://edb-with-videos-and-images-by-ascendapi.p.rapidapi.com/api/v1";

export async function searchExercises(search: string) {
  const params = new URLSearchParams({
    search,
  });

  const response = await fetch(
    `${BASE_URL}/exercises/search?${params}`,
    {
      headers: {
        "x-rapidapi-key": process.env.RAPIDAPI_KEY!,
        "x-rapidapi-host":
          "edb-with-videos-and-images-by-ascendapi.p.rapidapi.com",
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Exercise API error: ${response.status}`);
  }

  const exercises = await response.json();

  return exercises.data?.[0] ?? null;
}


export interface SearchExercisesParams {
  name?: string;
  keywords?: string;
  targetMuscles?: string;
  secondaryMuscles?: string;
  exerciseType?: string;
  bodyParts?: string;
  equipments?: string;
  limit?: string;
  after?: string;
  before?: string;
}

export async function searchExerciseswithParams(
  params: SearchExercisesParams = {}
) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      searchParams.append(key, value);
    }
  });

  const response = await fetch(
    `${BASE_URL}/exercises?${searchParams.toString()}`,
    {
      headers: {
        "x-rapidapi-key": process.env.RAPIDAPI_KEY!,
        "x-rapidapi-host":
          "edb-with-videos-and-images-by-ascendapi.p.rapidapi.com",
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Exercise API Error ${response.status}: ${errorText}`
    );
  }

  return response.json();
}
