import { defineConfig } from "vite";
export default defineConfig({
  optimizeDeps: { entries: ["index.html"] },
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        if (
          warning.code === "MODULE_LEVEL_DIRECTIVE" &&
          warning.message.includes('"use client"')
        )
          return;
        warn(warning);
      },
      output: {
        manualChunks(id) {
          if (
            id.includes("/node_modules/@mui/") ||
            id.includes("/node_modules/@emotion/")
          )
            return "material-ui";
        },
      },
    },
  },
  server: { proxy: { "/api": "http://127.0.0.1:8080" } },
});
