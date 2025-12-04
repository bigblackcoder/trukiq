/**
 * Public Configuration API
 * Returns non-sensitive configuration that needs to be available on the client
 *
 * GET /api/config/public
 */

export async function GET() {
  return Response.json({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  });
}
