import { defineConfig } from 'vite';

export default defineConfig({
	build: {
		ssr: 'src/lib/server/tools/stdio-entry.ts',
		target: 'node22',
		outDir: 'dist-tools',
		emptyOutDir: true,
		rollupOptions: {
			output: { entryFileNames: 'host.js' }
		}
	}
});
