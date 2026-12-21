import { handleRequest, initializeDatabase } from "../server/index.js";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(request, response) {
  try {
    const url = new URL(request.url, "http://localhost");
    const routePath = request.query?.path ?? url.searchParams.get("path");
    if (typeof routePath === "string" && routePath) {
      request.url = `/api/${routePath}`;
    }

    await initializeDatabase();
    await handleRequest(request, response);
  } catch (error) {
    console.error("Could not initialize the API:", error);
    response.writeHead(500, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(JSON.stringify({ error: "The server could not complete the request." }));
  }
}
