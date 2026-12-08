import { Linking, Platform } from 'react-native';

import {
  googleMapsDirectionsUrl,
  pakistanBiasedQuery,
} from './pakistanMaps';

export { estimateEtaMinutes, formatEtaLabel } from './eta';

function encodeQuery(value: string) {
  return encodeURIComponent(value.trim());
}

/** Open Google Maps directions (Pakistan-biased). */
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
    : pakistanBiasedQuery(input.address);
  if (!destination) throw new Error('No delivery address available');

  const webUrl = googleMapsDirectionsUrl(input);
  const appUrl = Platform.select({
    ios: `comgooglemaps://?daddr=${encodeQuery(destination)}&directionsmode=driving`,
    android: `google.navigation:q=${encodeQuery(destination)}`,
    default: webUrl,
  })!;

  try {
    const can = await Linking.canOpenURL(appUrl);
    await Linking.openURL(can ? appUrl : webUrl);
  } catch {
    await Linking.openURL(webUrl);
  }
}

/** Open Waze when installed; otherwise Google Maps (Pakistan). */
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
    wazeUrl = `waze://?q=${encodeQuery(pakistanBiasedQuery(input.address))}&navigate=yes`;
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
