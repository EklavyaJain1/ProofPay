import {defineConfig,loadEnv} from 'vite';
import {createApi} from './server/api.js';
export default defineConfig(({mode})=>{
Object.assign(process.env,loadEnv(mode,process.cwd(),''));
return {plugins:[{name:'proofpay-local-api',configureServer(server){const api=createApi();server.middlewares.use(api.handler);server.httpServer?.once('close',()=>api.close());}}],server:{host:'127.0.0.1',fs:{deny:['**/.env*','**/.data/**','**/*.pem','**/*.key']}},build:{rollupOptions:{output:{manualChunks:{three:['three']}}}}};
});

