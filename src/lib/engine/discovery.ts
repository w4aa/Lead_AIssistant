const PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY || "";
const PLACES_BASE_URL = "https://places.googleapis.com/v1/places:searchText";

export interface DiscoveredCompany {
  name: string;
  address: string;
  website?: string;
  phone?: string;
  google_place_id: string;
  region?: string;
}

export async function discoverCompanies(
  searchTerm: string,
  location?: string,
  maxResults: number = 20
): Promise<DiscoveredCompany[]> {
  if (!PLACES_API_KEY) {
    throw new Error("GOOGLE_PLACES_API_KEY is not configured");
  }

  const query = location ? `${searchTerm} ${location}` : searchTerm;

  const res = await fetch(PLACES_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": PLACES_API_KEY,
      "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.websiteUri,places.nationalPhoneNumber,places.id,places.addressComponents",
    },
    body: JSON.stringify({
      textQuery: query,
      maxResultCount: Math.min(maxResults, 20),
      languageCode: "it",
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Places API error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const places = data.places || [];

  return places.map((place: {
    displayName?: { text?: string };
    formattedAddress?: string;
    websiteUri?: string;
    nationalPhoneNumber?: string;
    id?: string;
    addressComponents?: Array<{ types?: string[]; longText?: string }>;
  }) => {
    const region = place.addressComponents?.find(
      (c: { types?: string[] }) => c.types?.includes("administrative_area_level_1")
    )?.longText;

    return {
      name: place.displayName?.text || "",
      address: place.formattedAddress || "",
      website: place.websiteUri,
      phone: place.nationalPhoneNumber,
      google_place_id: place.id || "",
      region,
    };
  });
}
