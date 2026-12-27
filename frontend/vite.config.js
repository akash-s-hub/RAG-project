import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/ask": "https://studydesk-api-wf5k.onrender.com",
      "/upload": "https://studydesk-api-wf5k.onrender.com",
      "/documents": "https://studydesk-api-wf5k.onrender.com",
    },
  },
});