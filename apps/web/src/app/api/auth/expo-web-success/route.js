import { getToken } from '@auth/core/jwt';

// Get allowed origins for postMessage - only allow the app's own origin
function getAllowedOrigin() {
	const authUrl = process.env.AUTH_URL;
	if (authUrl) {
		try {
			const url = new URL(authUrl);
			return url.origin;
		} catch {
			// Fall back to a safe default
		}
	}
	// In production, this should be configured via AUTH_URL
	return process.env.NODE_ENV === 'production' ? null : 'http://localhost:3001';
}

// Check if cookies should be secure (HTTPS)
function isSecureCookie() {
	const authUrl = process.env.AUTH_URL;
	return authUrl ? authUrl.startsWith('https') : false;
}

export async function GET(request) {
	const allowedOrigin = getAllowedOrigin();

	// Security: Refuse to respond if no valid origin is configured in production
	if (!allowedOrigin && process.env.NODE_ENV === 'production') {
		return new Response('Server configuration error', { status: 500 });
	}

	const secureCookie = isSecureCookie();

	const [token, jwt] = await Promise.all([
		getToken({
			req: request,
			secret: process.env.AUTH_SECRET,
			secureCookie,
			raw: true,
		}),
		getToken({
			req: request,
			secret: process.env.AUTH_SECRET,
			secureCookie,
		}),
	]);

	if (!jwt) {
		return new Response(
			`
			<html>
				<body>
					<script>
						window.parent.postMessage({ type: 'AUTH_ERROR', error: 'Unauthorized' }, ${JSON.stringify(allowedOrigin)});
					</script>
				</body>
			</html>
			`,
			{
				status: 401,
				headers: {
					'Content-Type': 'text/html',
				},
			}
		);
	}

	const message = {
		type: 'AUTH_SUCCESS',
		jwt: token,
		user: {
			id: jwt.sub,
			email: jwt.email,
			name: jwt.name,
		},
	};

	return new Response(
		`
		<html>
			<body>
				<script>
					window.parent.postMessage(${JSON.stringify(message)}, ${JSON.stringify(allowedOrigin)});
				</script>
			</body>
		</html>
		`,
		{
			headers: {
				'Content-Type': 'text/html',
			},
		}
	);
}
