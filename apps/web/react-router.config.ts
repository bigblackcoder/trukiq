import type { Config } from '@react-router/dev/config';

export default {
	appDirectory: './src/app',
	ssr: true,
	serverModuleFormat: 'esm',
} satisfies Config;
