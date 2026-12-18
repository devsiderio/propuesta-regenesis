// @ts-check
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// Sitio publicado en GitHub Pages con dominio propio.
// Final URL: https://regenesis.com.ar/ (raíz, sin subdirectorio)
const base = "/";

// Fechas de las actividades para el `lastmod` del sitemap. Se leen los
// frontmatter acá porque el sitemap se genera al final del build, fuera del
// ciclo de contenido de Astro.
const actividadesDir = path.resolve("src/content/actividades");
const lastmodPorRuta = new Map();
for (const archivo of await readdir(actividadesDir)) {
  if (!archivo.endsWith(".md")) continue;
  const contenido = await readFile(path.join(actividadesDir, archivo), "utf8");
  const frontmatter = contenido.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  const slug = frontmatter.match(/^slug:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1]?.trim();
  const fecha = frontmatter.match(/^date:\s*([0-9]{4}-[0-9]{2}-[0-9]{2})\s*$/m)?.[1];
  if (slug && fecha) lastmodPorRuta.set(`/actividades/${slug}/`, fecha);
}

// https://astro.build/config
export default defineConfig({
  site: "https://regenesis.com.ar",
  base,
  trailingSlash: "always",
  integrations: [
    sitemap({
      serialize(item) {
        const pathname = new URL(item.url).pathname;
        const lastmod = lastmodPorRuta.get(pathname);
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  server: { host: true, port: 4321 },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "hover",
  },
});
