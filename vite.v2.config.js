import {defineConfig} from 'vite'
// second version: source in v2-src/, built page in v2/. The first page at the root is left alone
export default defineConfig({base:'./',build:{outDir:'../v2',emptyOutDir:true,assetsDir:'assets',modulePreload:{polyfill:false}}})
