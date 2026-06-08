import { federation } from "@module-federation/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import moduleFederationConfig from "./module-federation.config";

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const port = Number(env.VITE_PORT ?? 5173);
  const backendTarget = env.VITE_BACKEND_TARGET || env.BACKEND_TARGET;
  const proxyPrefix = env.VITE_BACKEND_PROXY_PREFIX || "/api";
  const stripPrefix = env.VITE_BACKEND_STRIP_PREFIX;

  return {
    plugins: [react(), federation(moduleFederationConfig)],
    server: {
      port,
      origin: env.VITE_REMOTE_ORIGIN || `http://localhost:${port}`,
      proxy: backendTarget
        ? {
            [proxyPrefix]: {
              target: backendTarget,
              changeOrigin: true,
              secure: false,
              ws: true,
              rewrite: stripPrefix
                ? (path) =>
                    path.replace(new RegExp(`^${escapeRegExp(stripPrefix)}`), "")
                : undefined
            }
          }
        : undefined
    },
    preview: {
      port: Number(env.VITE_PREVIEW_PORT ?? 4173)
    },
    build: {
      target: "es2022",
      sourcemap: true,
      modulePreload: false
    }
  };
});

