"use client";

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const buildBoundingBox = (latitude, longitude, radiusKm) => {
  const lat = Number(latitude);
  const lng = Number(longitude);
  const safeRadiusKm = Math.max(Number(radiusKm) || 1, 1);

  const latDelta = safeRadiusKm / 111;
  const lngDelta = safeRadiusKm / (111 * Math.max(Math.cos((lat * Math.PI) / 180), 0.1));

  const minLat = clamp(lat - latDelta, -85, 85);
  const maxLat = clamp(lat + latDelta, -85, 85);
  const minLng = clamp(lng - lngDelta, -180, 180);
  const maxLng = clamp(lng + lngDelta, -180, 180);

  return [minLng, minLat, maxLng, maxLat];
};

const buildEmbedUrl = ({ latitude, longitude, radiusKm, markerLatitude, markerLongitude }) => {
  const [minLng, minLat, maxLng, maxLat] = buildBoundingBox(latitude, longitude, radiusKm);
  const markerLat = markerLatitude ?? latitude;
  const markerLng = markerLongitude ?? longitude;

  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng}%2C${minLat}%2C${maxLng}%2C${maxLat}&layer=mapnik&marker=${markerLat}%2C${markerLng}`;
};

const buildOpenStreetMapLink = (latitude, longitude) =>
  `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=15/${latitude}/${longitude}`;

export function BookingMap({
  title,
  subtitle,
  centerLatitude,
  centerLongitude,
  radiusKm = 5,
  markerLatitude,
  markerLongitude,
}) {
  const embedUrl = buildEmbedUrl({
    latitude: centerLatitude,
    longitude: centerLongitude,
    radiusKm,
    markerLatitude,
    markerLongitude,
  });

  const mapLink = buildOpenStreetMapLink(
    markerLatitude ?? centerLatitude,
    markerLongitude ?? centerLongitude
  );

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-sm">
      <div className="flex items-start justify-between gap-4 px-6 py-4">
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <a
          href={mapLink}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-primary hover:underline"
        >
          Open in OpenStreetMap
        </a>
      </div>
      <div className="h-[360px] w-full border-t border-border bg-slate-100">
        <iframe
          title={title}
          src={embedUrl}
          className="h-full w-full"
          loading="lazy"
        />
      </div>
    </div>
  );
}
