// Simple utility to fetch nearby POIs from OpenStreetMap
const OVERPASS_API = 'https://overpass-api.de/api/interpreter';

export async function findNearbyPOIs(lat, lng, radius = 150) {
    // SIMPLIFIED QUERY: Radius reduced to 150m for speed
    const query = `
    [out:json][timeout:10];
    (
      node["leisure"="park"](around:${radius},${lat},${lng});
      node["amenity"~"cafe|bench"](around:${radius},${lat},${lng});
      node["natural"="tree"](around:${radius},${lat},${lng});
    );
    out body 5;
  `;

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000); // 6s timeout

        const response = await fetch(`${OVERPASS_API}?data=${encodeURIComponent(query)}`, {
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) throw new Error('OSM Fetch Failed');

        const data = await response.json();
        return data.elements.map(el => ({
            id: el.id,
            type: el.tags.leisure || el.tags.amenity || el.tags.natural || 'location',
            lat: el.lat,
            lng: el.lon,
            name: el.tags.name || cleanType(el.tags.leisure || el.tags.amenity || el.tags.natural)
        }));
    } catch (err) {
        console.warn('OSM access failed or timed out, using fallback.', err);
        return []; // Return empty to trigger fallback generation
    }
}

function cleanType(type) {
    if (!type) return 'Unknown Spot';
    return type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ');
}

export function generateQuestFromPOI(poi, userLat, userLng) {
    let task = "Take a photo of this location";
    const type = poi.type ? poi.type.toLowerCase() : 'spot';

    if (type.includes('tree')) task = "Take a close-up photo of the bark";
    if (type.includes('bench')) task = "Take a photo of the view from this bench";
    if (type.includes('fountain')) task = "Take a photo of the water";
    if (type.includes('cafe')) task = "Take a photo of something delicious";

    return {
        location: `POINT(${poi.lng} ${poi.lat})`,
        task_type: type,
        description: task,
        radius_m: 30,
        location_type: poi.name || cleanType(type)
    };
}
