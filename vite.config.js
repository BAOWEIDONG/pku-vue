import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

function normalizeBasePath(value) {
  const raw = String(value || "/pku-vue/").trim();
  if (raw === "." || raw === "./") return "./";
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  return path.endsWith("/") ? path : `${path}/`;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, rootDir, "");
  return {
    base: normalizeBasePath(env.VITE_BASE_PATH),
    plugins: [vue()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url))
      }
    },
    build: {
      target: "es2020",
      cssCodeSplit: true,
      chunkSizeWarningLimit: 1200
    }
  };
});
