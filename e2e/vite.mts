import { resolve } from "node:path";
import { defineConfig } from "vite";
import app from "../vite.config.mts";

export default defineConfig({
  ...app,
  cacheDir: "node_modules/.vite-captures",
  resolve: {
    alias: [
      {
        find: /^(?:.*\/utils\/firebase|firebase\/(?:auth|analytics|database|functions))$/,
        replacement: resolve("e2e/firebase.mjs"),
      },
    ],
  },
});
