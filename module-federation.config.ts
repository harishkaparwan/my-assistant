import { createModuleFederationConfig } from "@module-federation/vite";
import pkg from "./package.json" with { type: "json" };

export default createModuleFederationConfig({
  name: "assistant_micro_app",
  filename: "remoteEntry.js",
  exposes: {
    "./AssistantMicroApp": "./src/components/AssistantMicroApp.tsx",
    "./mount": "./src/mount.tsx",
    "./custom-element": "./src/custom-element.tsx",
    "./config": "./src/config.ts"
  },
  shared: {
    react: {
      singleton: true,
      requiredVersion: pkg.peerDependencies.react
    },
    "react-dom": {
      singleton: true,
      requiredVersion: pkg.peerDependencies["react-dom"]
    }
  },
  bundleAllCSS: true,
  manifest: true
});

