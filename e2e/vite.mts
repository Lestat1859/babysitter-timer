import { resolve } from "node:path";
import { defineConfig } from "vite";
import app from "../vite.config.mts";

export default defineConfig({
  ...app,
  cacheDir: "node_modules/.vite-captures",
  resolve: {
    alias: [
      { find: "@", replacement: resolve("src") },
      {
        find: /^(?:.*\/utils\/firebase|firebase\/(?:auth|analytics|database))$/,
        replacement: resolve("e2e/firebase.mjs"),
      },
    ],
  },
});
