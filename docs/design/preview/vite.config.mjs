// Runs the real app with sample data in memory instead of Firebase, to look at every page without an
// account. For development only; never part of the build. See README.md next to this file.
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tw from '@tailwindcss/vite';
const root=fileURLToPath(new URL('../../../',import.meta.url));
for(const k of ['FIREBASE_API_KEY','FIREBASE_AUTH_DOMAIN','FIREBASE_PROJECT_ID','FIREBASE_STORAGE_BUCKET','FIREBASE_MESSAGING_SENDER_ID','FIREBASE_APP_ID','CLOUDINARY_CLOUD_NAME','CLOUDINARY_UPLOAD_PRESET'])process.env['VITE_'+k]='demo';
const here=fileURLToPath(new URL('.',import.meta.url));
const fakes=/\/src\/features\/(library\/songApi|discover\/(publicSongApi|publicPlaylistApi|pinApi)|playlists\/playlistApi|folders\/folderApi|rooms\/(roomApi|clockApi)|stats\/(playStatsApi|trendingApi)|player\/playerApi|invites\/inviteApi|podcasts\/podcastApi)\.ts$/;
export default {root,configFile:false,cacheDir:root+'node_modules/.vite-preview',define:{__APP_VERSION__:'"preview"',__BUILD_TIME__:JSON.stringify(new Date().toISOString())},
 plugins:[{name:'fakes',enforce:'pre',async resolveId(id,from){if(from?.includes('/design/preview/'))return;const r=await this.resolve(id,from,{skipSelf:true});if(!r)return;const p=r.id.split('?')[0];if(fakes.test(p))return here+'fake.ts';if(p.endsWith('/auth/AuthProvider.tsx'))return here+'auth.tsx';if(p.endsWith('/config/firebase.ts')||p.endsWith('/pwa/registerPwa.ts'))return here+'none.ts'}},react(),tw()],
 resolve:{alias:{'@':root+'src'},dedupe:['react','react-dom']},server:{port:5199,fs:{allow:[root,here]},hmr:false}};
