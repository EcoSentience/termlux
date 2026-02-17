import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';
import { spawnSync } from 'child_process';

function gitStatusPlugin(): Plugin {
	const cwd = process.cwd();
	const enabled = process.env.TERMLUX_ENABLE_GIT_STATUS === '1';

	function gitCmd(args: string[]): string {
		const result = spawnSync('git', args, { cwd, encoding: 'utf-8' });
		if (result.status !== 0) return '';
		return result.stdout.trim();
	}

	function gitHasUpstream(): boolean {
		const result = spawnSync('git', ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'], {
			cwd,
			encoding: 'utf-8'
		});
		return result.status === 0;
	}

	return {
		name: 'termlux-git-status-api',
		configureServer(server) {
			server.middlewares.use('/api/git-status', (_req, res) => {
				if (!enabled) {
					res.statusCode = 404;
					res.end('Not found');
					return;
				}

				const branch = gitCmd(['rev-parse', '--abbrev-ref', 'HEAD']);
				const commit = gitCmd(['rev-parse', '--short', 'HEAD']);
				const commitMsg = gitCmd(['log', '-1', '--format=%s']);
				const dirty = gitCmd(['status', '--porcelain']).length > 0;

				let ahead = 0;
				let behind = 0;
				if (gitHasUpstream()) {
					ahead = parseInt(gitCmd(['rev-list', '--count', '@{u}..HEAD'])) || 0;
					behind = parseInt(gitCmd(['rev-list', '--count', 'HEAD..@{u}'])) || 0;
				}

				res.setHeader('Content-Type', 'application/json');
				res.end(
					JSON.stringify({
						branch,
						commit,
						commitMsg,
						ahead,
						behind,
						dirty
					})
				);
			});
		}
	};
}

const proxyTarget = process.env.TERMLUX_GATEWAY_PROXY_TARGET || 'http://localhost:18790';

export default defineConfig({
	plugins: [gitStatusPlugin(), sveltekit()],
	server: {
		proxy: {
			'/gateway': {
				target: proxyTarget,
				changeOrigin: true,
				rewrite: (path) => path.replace(/^\/gateway/, ''),
				ws: true
			}
		}
	}
});
