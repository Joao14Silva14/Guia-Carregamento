import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { BASE } from "./src/base.js";

// O guia vive em goldenergy.pt/mobilidade-eletrica/como-carregar/ (proxy da Signed para o Vercel).
// Os ficheiros ficam na mesma pasta dentro de dist/, para o Vercel e o proxy usarem os mesmos caminhos.
export default defineConfig({
  base: BASE,
  plugins: [react()],
  build: {
    outDir: "dist" + BASE.replace(/\/$/, ""),
    emptyOutDir: true,
    target: "es2020",
    cssMinify: true,
    reportCompressedSize: false,
    rollupOptions: {
      output: { manualChunks: { react: ["react", "react-dom"] } },
    },
  },
});
