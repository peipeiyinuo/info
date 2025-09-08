import {loadEnv, defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue'
// import mkcert from 'vite-plugin-mkcert'
import path from "path";

export default ({mode}: { mode: any }) => {
    const env = loadEnv(mode, process.cwd());
    console.log(env);
    return defineConfig(
        {
            base: './',
            mode: 'development',
            server: {
                open: true,
                host: true,
                fs: {
                    strict: false,
                },
                /** 跨域设置允许 */
                cors: true,
                proxy: {
                    '/api': {
                        target: 'http://www.airrp-test.com/airrp/fleet',
                        // target: 'http://10.0.20.250:8080/airrp/fleet/',
                        changeOrigin: true,
                        rewrite: (path: any) => path.replace(/^\/api/, ''),
                    },
                },
            },
            plugins: [vue(),],
            resolve: {
                alias: {
                    '@': path.resolve(__dirname, './src'),
                },
            },
        },
    )
}
