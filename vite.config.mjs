import { defineConfig } from "vite";

export default defineConfig({
  build: { outDir: "../dist", emptyOutDir: false },
  server: {
    proxy: {
      "/api": {
        target: process.env.API_TARGET || "http://127.0.0.1:3000",
        changeOrigin: false,
      },
    },
  },
});
