import { getToken } from '@auth/core/jwt';
import { getContext } from 'hono/context-storage';

// Check if cookies should be secure (HTTPS)
function isSecureCookie() {
	const authUrl = process.env.AUTH_URL;
	return authUrl ? authUrl.startsWith('https') : false;
}

export default function CreateAuth() {
	const auth = async () => {
		const c = getContext();
		const token = await getToken({
			req: c.req.raw,
			secret: process.env.AUTH_SECRET,
			secureCookie: isSecureCookie(),
		});
		if (token) {
			return {
				user: {
					id: token.sub,
					email: token.email,
					name: token.name,
					image: token.picture,
				},
				expires: token.exp.toString(),
			};
		}
	};
	return {
		auth,
	};
}
