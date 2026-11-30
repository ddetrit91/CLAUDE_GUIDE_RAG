import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: false,
  functions: {
    rag: {
      name: "Claude Guide RAG API",
      source: "./functions/rag.ts",
      env: {
        ORIGIN_SECRET: { value: process.env.ORIGIN_SECRET, required: true },
      },
    },
  },
  buckets: {
    uploads: { access: "private" },
  },
  branch: (branch) => {
    if (branch.isDefault) {
      return {
        functions: {
          rag: { runtime: "nodejs24" },
        },
      };
    }
    if (!branch.exists) {
      return {
        ttl: "7d",
        functions: {
          rag: { runtime: "nodejs24" },
        },
      };
    }
    return {};
  },
});
