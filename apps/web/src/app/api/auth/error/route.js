/**
 * Auth Error Route
 * Handles authentication errors and returns JSON response
 * This route is required by Auth.js to handle error cases
 */

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description') || searchParams.get('errorDescription');

  // Return JSON error response (not HTML)
  return Response.json(
    {
      error: error || 'Unknown error',
      error_description: errorDescription || 'An authentication error occurred',
    },
    { status: 400 }
  );
}

export async function POST(request) {
  try {
    const body = await request.json();
    return Response.json(
      {
        error: body.error || 'Unknown error',
        error_description: body.error_description || body.errorDescription || 'An authentication error occurred',
      },
      { status: 400 }
    );
  } catch (e) {
    return Response.json(
      {
        error: 'Invalid request',
        error_description: 'Could not parse error request',
      },
      { status: 400 }
    );
  }
}

