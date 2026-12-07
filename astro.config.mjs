// @ts-check
import { defineConfig, envField } from 'astro/config';
import wix from "@wix/astro";
import wixPages from "@wix/astro-pages";
import tailwindcss from "@tailwindcss/vite";

import react from "@astrojs/react";
import wixHostingAdapter from "@wix/astro-wix-hosting-adapter";

// https://astro.build/config
export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
    // Pre-bundle island deps up front: discovering them on first load re-optimizes, reloads,
    // and leaves two React copies ("Cannot read properties of null (reading 'useState')").
    // One React for every island and pre-bundled package (storefront packages split it otherwise).
    resolve: { dedupe: ["react", "react-dom"] },
    optimizeDeps: { include: ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime", "lucide-react", "@wix/sdk", "@wix/members", "@wix/identity", "posthog-js", "@wix/stores", "@wix/categories", "@wix/ecom", "@wix/redirects", "three", "three/examples/jsm/loaders/GLTFLoader.js", "three/examples/jsm/libs/meshopt_decoder.module.js", "three/examples/jsm/controls/OrbitControls.js", "@react-three/fiber", "@wix/sdk-runtime/context", "@wix/sdk/auth/site-session", "@wix/headless-site", "@wix/site", "@wix/dashboard/internal", "@astrojs/react/client.js", "astro > cssesc", "astro > aria-query", "astro > axobject-query"] },
  },
  integrations: [wix(), wixPages(), react()],
  security: { checkOrigin: false },
  adapter: wixHostingAdapter(),

  image: {
    domains: ["static.wixstatic.com"],
  },

  output: "server",

  // PostHog (plan 05). The project token is public by design (it ships in the bundle); it still
  // lives in env, set with `wix env set`, not in source.
  env: {
    schema: {
      PUBLIC_POSTHOG_KEY: envField.string({ context: "client", access: "public", optional: true }),
      PUBLIC_POSTHOG_HOST: envField.string({ context: "client", access: "public", default: "https://us.i.posthog.com" }),
    },
  },
});
