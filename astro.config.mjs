// @ts-check
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// Fork de vista previa: se publica como página de proyecto de GitHub Pages,
// en un subdirectorio y sin dominio propio. El repo de la asociación usa
// https://regenesis.com.ar/ con base "/".
const site = "https://devsiderio.github.io";
const base = "/propuesta-regenesis";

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

const baseSinBarra = base.replace(/\/$/, "");

// https://astro.build/config
export default defineConfig({
  site,
  base,
  trailingSlash: "always",
  integrations: [
    sitemap({
      serialize(item) {
        const pathname = new URL(item.url).pathname;
        const ruta =
          baseSinBarra && pathname.startsWith(`${baseSinBarra}/`)
            ? pathname.slice(baseSinBarra.length)
            : pathname;
        const lastmod = lastmodPorRuta.get(ruta);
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
