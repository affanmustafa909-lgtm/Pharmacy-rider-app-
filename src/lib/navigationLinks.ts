import { Linking, Platform } from 'react-native';

export { estimateEtaMinutes, formatEtaLabel } from './eta';

function encodeQuery(value: string) {
  return encodeURIComponent(value.trim());
}

/** Open Google Maps directions to an address (or lat/lng when provided). */
export async function openGoogleMapsNavigation(input: {
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
}) {
  const hasCoords =
    typeof input.lat === 'number' &&
    typeof input.lng === 'number' &&
    Number.isFinite(input.lat) &&
    Number.isFinite(input.lng);
  const destination = hasCoords
    ? `${input.lat},${input.lng}`
    : input.address?.trim() || '';
  if (!destination) throw new Error('No delivery address available');

  const appUrl = Platform.select({
    ios: `comgooglemaps://?daddr=${encodeQuery(destination)}&directionsmode=driving`,
    android: `google.navigation:q=${encodeQuery(destination)}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${encodeQuery(destination)}&travelmode=driving`,
  })!;
  const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeQuery(destination)}&travelmode=driving`;

  try {
    const can = await Linking.canOpenURL(appUrl);
    await Linking.openURL(can ? appUrl : webUrl);
  } catch {
    await Linking.openURL(webUrl);
  }
}

/** Open Waze navigation when installed; otherwise falls back to Google Maps web. */
export async function openWazeNavigation(input: {
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
}) {
  const hasCoords =
    typeof input.lat === 'number' &&
    typeof input.lng === 'number' &&
    Number.isFinite(input.lat) &&
    Number.isFinite(input.lng);

  let wazeUrl = '';
  if (hasCoords) {
    wazeUrl = `waze://?ll=${input.lat},${input.lng}&navigate=yes`;
  } else if (input.address?.trim()) {
    wazeUrl = `waze://?q=${encodeQuery(input.address)}&navigate=yes`;
  } else {
    throw new Error('No delivery address available');
  }

  try {
    const can = await Linking.canOpenURL(wazeUrl);
    if (can) {
      await Linking.openURL(wazeUrl);
      return;
    }
  } catch {
    /* fall through */
  }
  await openGoogleMapsNavigation(input);
}
