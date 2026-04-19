import { createExpressMiddleware } from "@trpc/server/adapters/express";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default {
  async fetch(request: Request, env: any): Promise<Response> {
    const app = express();

    // Configure environment
    Object.assign(process.env, {
      DATABASE_URL: env.DATABASE_URL,
      JWT_SECRET: env.JWT_SECRET,
      VITE_APP_ID: env.VITE_APP_ID || "polfaucet-app",
      NODE_ENV: "production",
    });

    // Middleware
    app.use(express.json({ limit: "50mb" }));
    app.use(express.urlencoded({ limit: "50mb", extended: true }));

    registerStorageProxy(app);
    registerOAuthRoutes(app);

    // tRPC API
    app.use(
      "/api/trpc",
      createExpressMiddleware({
        router: appRouter,
        createContext,
      })
    );

    // Serve static files
    const distPath = path.join(__dirname, "../../dist/public");
    app.use(express.static(distPath));

    // Fallback to index.html for SPA
    app.use("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });

    // Convert Express to fetch handler
    return new Promise((resolve) => {
      const server = app.listen(0, () => {
        const handler = (req: Request) => {
          return new Promise<Response>((res) => {
            app(
              new Request(req, {
                cf: (req as any).cf,
              }) as any,
              {
                status: (code: number) => ({ code }),
                setHeader: () => {},
                end: (data: any) => res(new Response(data)),
              } as any
            );
          });
        };
        resolve(handler(request));
      });
    });
  },
};
