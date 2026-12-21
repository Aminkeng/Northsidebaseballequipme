import { handleRequest, initializeDatabase } from "../server/index.js";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(request, response) {
  try {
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
