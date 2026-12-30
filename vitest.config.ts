import { defineConfig } from "vitest/config"
import path from "path"

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
  },
  resolve: {
    alias: {
      "next/font/google": path.resolve(__dirname, "./src/test/next-font.ts"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
