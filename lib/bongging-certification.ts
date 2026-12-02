// 봉그깅 인증 요청에 싣는 사진 정보 도우미. 서버로 보내는 일은 lib/bongging-api.ts 가 한다.

export type BonggingLocationSource = 'exif' | 'device' | 'none';

export function readGpsFromExif(exif: unknown): { latitude: number; longitude: number } | null {
  const record = asRecord(exif);
  if (!record) {
    return null;
  }

  const nested = asRecord(record['{GPS}']) ?? asRecord(record.GPS);
  return coordinatesFrom(nested) ?? coordinatesFrom(record);
}

function coordinatesFrom(source: Record<string, unknown> | null): { latitude: number; longitude: number } | null {
  if (!source) {
    return null;
  }
  const latitude = toCoordinate(source.GPSLatitude ?? source.Latitude, source.GPSLatitudeRef ?? source.LatitudeRef);
  const longitude = toCoordinate(source.GPSLongitude ?? source.Longitude, source.GPSLongitudeRef ?? source.LongitudeRef);
  if (latitude == null || longitude == null || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return null;
  }

  return { latitude, longitude };
}

// 사진 정보(EXIF)의 촬영 시각 → ISO 문자열. 시간대가 없으면 폰 시간대로 본다. 없거나 이상하면 null.
export function readCapturedAtFromExif(exif: unknown): string | null {
  const record = asRecord(exif);
  if (!record) {
    return null;
  }
  const nested = asRecord(record['{Exif}']) ?? asRecord(record.Exif);
  const raw = [nested?.DateTimeOriginal, record.DateTimeOriginal, nested?.DateTimeDigitized, record.DateTime].find(
    (value): value is string => typeof value === 'string',
  );
  const match = raw?.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!match) {
    return null;
  }
  const [, y, mo, d, h, mi, se] = match.map(Number);
  const offsetRaw = [nested?.OffsetTimeOriginal, record.OffsetTimeOriginal].find(
    (value): value is string => typeof value === 'string',
  );
  const offset = offsetRaw?.match(/^([+-])(\d{2}):(\d{2})$/);
  const date = offset
    ? new Date(Date.UTC(y, mo - 1, d, h, mi, se) - (offset[1] === '-' ? -1 : 1) * (Number(offset[2]) * 60 + Number(offset[3])) * 60000)
    : new Date(y, mo - 1, d, h, mi, se);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function toCoordinate(value: unknown, ref: unknown): number | null {
  const decimal = toDecimal(value);
  if (decimal == null || Number.isNaN(decimal)) {
    return null;
  }
  return applyHemisphere(decimal, ref);
}

function toDecimal(value: unknown): number | null {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    return value.includes(',') ? fromRationalList(value.split(',')) : fromRational(value);
  }
  if (Array.isArray(value)) {
    return fromParts(value);
  }
  return null;
}

function fromRationalList(parts: string[]): number | null {
  return fromParts(parts.map((part) => fromRational(part.trim())));
}

function fromParts(parts: unknown[]): number | null {
  const [degrees, minutes = 0, seconds = 0] = parts;
  if (typeof degrees !== 'number' || typeof minutes !== 'number' || typeof seconds !== 'number') {
    return null;
  }
  const sign = degrees < 0 ? -1 : 1;
  return sign * (Math.abs(degrees) + minutes / 60 + seconds / 3600);
}

function fromRational(value: string): number | null {
  if (value.includes('/')) {
    const [numerator, denominator] = value.split('/').map((part) => Number(part));
    if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
      return null;
    }
    return numerator / denominator;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function applyHemisphere(value: number, ref: unknown): number {
  if (typeof ref !== 'string') {
    return value;
  }
  const direction = ref.toUpperCase();
  const absolute = Math.abs(value);
  if (direction === 'S' || direction === 'W') {
    return -absolute;
  }
  if (direction === 'N' || direction === 'E') {
    return absolute;
  }
  return value;
}
