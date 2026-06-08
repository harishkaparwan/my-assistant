import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist-lib",
    target: "es2022",
    sourcemap: true,
    cssCodeSplit: true,
    lib: {
      entry: "src/index.ts",
      name: "AssistantMicroApp",
      formats: ["es", "umd"],
      fileName: (format) =>
        format === "es" ? "assistant-micro-app.js" : "assistant-micro-app.umd.cjs"
    },
    rollupOptions: {
      external: ["react", "react-dom", "react-dom/client", "react/jsx-runtime"],
      output: {
        globals: {
          react: "React",
          "react-dom": "ReactDOM",
          "react-dom/client": "ReactDOM",
          "react/jsx-runtime": "React"
        }
      }
    }
  }
});
