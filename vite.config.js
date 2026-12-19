import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 라이브러리 묶음 나누기. React 런타임(jsx-runtime · react-dom/client)과 Vite의 지연 로딩 도우미를
// react-vendor에 명시해 두지 않으면 three-react 묶음에 섞여 들어가, three.js를 쓰지 않는
// 화면(상세 페이지 등)도 three.js를 먼저 받게 된다.
const CHUNKS = [
  ['react-vendor', /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]|vite[\\/]preload-helper/],
  ['router', /[\\/]node_modules[\\/](react-router|react-router-dom|cookie|set-cookie-parser)[\\/]/],
  ['three-core', /[\\/]node_modules[\\/]three[\\/]/],
  ['three-react', /[\\/]node_modules[\\/](@react-three|three-stdlib|three-mesh-bvh|troika-[^\\/]+|camera-controls|maath|meshline|stats-gl|stats\.js|detect-gpu|hls\.js|suspend-react|its-fine|zustand|tunnel-rat|react-reconciler|@monogrid|@use-gesture|glsl-noise|react-composer|@mediapipe|utility-types|bidi-js|webgl-sdf-generator|webgl-constants|lodash\.(clamp|omit|pick)|potpack|draco3d|fflate|@tweenjs|lil-gui|ktx-parse|zstddec)[\\/]/],
  ['motion', /[\\/]node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/],
]

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          for (const [name, pattern] of CHUNKS) {
            if (pattern.test(id)) return name
          }
        },
      },
    },
  },
})
