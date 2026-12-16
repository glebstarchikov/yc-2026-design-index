import { fileURLToPath } from "node:url"
import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

const root = fileURLToPath(new URL(".", import.meta.url))

function pitchApi(): Plugin {
  return {
    name: "pitch-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0]
        if (!url || !url.startsWith("/api/")) return next()
        const chunks: Buffer[] = []
        for await (const chunk of req) chunks.push(Buffer.from(chunk))
        const body = Buffer.concat(chunks)
        const request = new Request(`http://localhost${req.url}`, {
          method: req.method,
          headers: req.headers as HeadersInit,
          body: req.method === "GET" || req.method === "HEAD" ? undefined : body,
        })
        const mod = await import(url === "/api/idea" ? "./api/idea.ts" : url === "/api/jury" ? "./api/jury.ts" : url === "/api/tts" ? "./api/tts.ts" : "./api/stt.ts")
        const response: Response = await mod.POST(request)
        res.statusCode = response.status
        response.headers.forEach((value, key) => res.setHeader(key, value))
        if (!response.body) {
          res.end()
          return
        }
        const reader = response.body.getReader()
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          res.write(Buffer.from(value))
        }
        res.end()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pitchApi()],
  resolve: { alias: { "@": path.resolve(root, "src") } },
})
