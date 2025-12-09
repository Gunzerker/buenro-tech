import { IData } from "src/models/data.schema";

type RawData = Record<string, any>;

const fieldMapping: Record<string, keyof IData> = {
  id: 'id',
  name: 'name',
  city: 'city',
  country: 'country',
  availability: 'isAvailable',
  isAvailable: 'isAvailable',
  priceForNight: 'priceForNight',
  pricePerNight: 'priceForNight',
  priceSegment: 'priceSegment',
};

export function normalizeData(data: RawData): IData {
  const normalized: Partial<IData> = {};

  for (const key in data) {
    // Handle nested "address" separately
    if (key === 'address' && typeof data.address === 'object') {
      normalized.city = data.address.city;
      normalized.country = data.address.country;
      continue;
    }

    const normalizedKey = fieldMapping[key];
    if (normalizedKey) {
      (normalized as any)[normalizedKey] = data[key];
    }
  }


  return {
    id: normalized.id ?? 'unknown',
    name: normalized.name ?? 'unknown',
    city: normalized.city ?? 'unknown',
    country: normalized.country,
    isAvailable: normalized.isAvailable ?? false,
    priceForNight: normalized.priceForNight ?? 0,
    priceSegment: normalized.priceSegment,
  };
}