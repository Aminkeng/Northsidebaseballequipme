import { Buffer } from "node:buffer";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { randomUUID, timingSafeEqual } from "node:crypto";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { currencyRates, products as catalog } from "../src/lib/data.js";
import { createSessionToken, hashPassword, hashSessionToken, verifyPassword } from "./auth.js";
import {
  sendContactEmail,
  sendManualPaymentRequestNotification,
  sendPasswordResetEmail,
  sendPaymentConfirmationEmail,
  sendShipmentUpdateEmail,
} from "./mail.js";
import { connectToMongoDB, disconnectFromMongoDB, getMongoDBUri } from "./mongodb.js";
import {
  HttpError,
  validateContact,
  validateLogin,
  validateOrderInquiry,
  validatePasswordReset,
  validatePasswordResetRequest,
  validateShipmentUpdate,
  validateSignup,
} from "./validation.js";

const envFile = fileURLToPath(new URL("./.env", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const port = Number(process.env.API_PORT || 3001);
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
let database;
let databaseInitialization;

function requireDatabase() {
  if (!database) {
    throw new HttpError(
      503,
      "MongoDB is not configured. Set MONGODB_URI to enable customer data and submissions.",
    );
  }
}

async function initializeDatabaseOnce() {
  if (!getMongoDBUri()) {
    console.warn("MongoDB is not configured. Starting the read-only catalog API; account and submission features require MongoDB.");
    return;
  }
  const client = await connectToMongoDB();
  database = client.db(process.env.MONGODB_DATABASE || "baseball_collections");
  await database.command({ ping: 1 });

  await database.collection("customers").createIndex({ loginId: 1 }, { unique: true });
  await database.collection("auth_sessions").createIndex({ tokenHash: 1 }, { unique: true });
  await database.collection("auth_sessions").createIndex({ expiresAt: 1 });
  await database.collection("password_reset_tokens").createIndex({ tokenHash: 1 }, { unique: true });
  await database.collection("password_reset_tokens").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await database.collection("password_reset_tokens").createIndex({ customerId: 1, createdAt: -1 });
  await database.collection("order_inquiries").createIndex({ customerId: 1, createdAt: -1 });
  await database.collection("contacts").createIndex({ createdAt: -1 });
  await database.collection("products").createIndex({ id: 1 }, { unique: true });
  await database.collection("auth_sessions").deleteMany({ expiresAt: { $lte: new Date() } });

  await database.collection("products").bulkWrite(
    catalog.map((product) => ({
      updateOne: {
        filter: { id: product.id },
        update: {
          $set: {
            id: product.id,
            cat: product.cat,
            brand: product.brand,
            name: product.name,
            detail: product.detail,
            badge: product.badge,
            price: product.price,
            oldPrice: product.oldPrice ?? null,
            rating: product.rating,
            hue: product.hue,
            image: product.image,
            imageAlt: product.imageAlt,
            inStock: product.inStock !== false,
            url: product.url ?? null,
          },
        },
        upsert: true,
      },
    })),
    { ordered: false },
  );
  await database.collection("products").deleteMany({
    id: { $nin: catalog.map((product) => product.id) },
  });
}

export function initializeDatabase() {
  if (!databaseInitialization) {
    databaseInitialization = initializeDatabaseOnce().catch((error) => {
      databaseInitialization = undefined;
      throw error;
    });
  }
  return databaseInitialization;
}

function sessionCookie(token, maxAge = SESSION_TTL_SECONDS) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `baseball_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

function getSessionToken(request) {
  const cookie = request.headers.cookie?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith("baseball_session="));
  return cookie?.slice("baseball_session=".length) || "";
}

function requireShipmentAdmin(request) {
  const expected = process.env.SHIPMENT_ADMIN_TOKEN || "";
  if (expected.length < 32) {
    throw new HttpError(503, "Shipment administration is not configured. Set a random SHIPMENT_ADMIN_TOKEN of at least 32 characters.");
  }
  const provided = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1] || "";
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (
    providedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    throw new HttpError(401, "A valid shipment administrator token is required.");
  }
}

function getPasswordResetBaseUrl() {
  const configuredUrl = process.env.PUBLIC_APP_URL;
  if (!configuredUrl && process.env.NODE_ENV === "production") {
    throw new HttpError(503, "Password recovery is not configured. Set PUBLIC_APP_URL to the public HTTPS website URL.");
  }

  let baseUrl;
  try {
    baseUrl = new URL(configuredUrl || "http://127.0.0.1:5173");
  } catch {
    throw new HttpError(503, "PUBLIC_APP_URL must be a valid website URL.");
  }
  if (
    !["http:", "https:"].includes(baseUrl.protocol) ||
    baseUrl.username ||
    baseUrl.password ||
    baseUrl.search ||
    baseUrl.hash ||
    (process.env.NODE_ENV === "production" && baseUrl.protocol !== "https:")
  ) {
    throw new HttpError(503, "PUBLIC_APP_URL must be an HTTPS website URL in production.");
  }
  return baseUrl.origin;
}

async function createSession(customerId) {
  const token = createSessionToken();
  await database.collection("auth_sessions").deleteMany({ expiresAt: { $lte: new Date() } });
  await database.collection("auth_sessions").insertOne({
    tokenHash: hashSessionToken(token),
    customerId,
    expiresAt: new Date(Date.now() + SESSION_TTL_SECONDS * 1000),
    createdAt: new Date(),
  });
  return token;
}

async function getCurrentUser(request) {
  const token = getSessionToken(request);
  if (!/^[\da-f]{64}$/i.test(token)) return null;
  const session = await database.collection("auth_sessions").findOne({
    tokenHash: hashSessionToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!session) return null;
  const customer = await database.collection("customers").findOne({ id: session.customerId });
  if (!customer) return null;
  return { id: customer.id, name: customer.name, loginId: customer.loginId };
}

function send(response, status, result, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  response.end(JSON.stringify(result));
}

async function readJson(request) {
  if (!request.headers["content-type"]?.startsWith("application/json")) {
    throw new HttpError(415, "Content-Type must be application/json.");
  }

  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 32 * 1024) {
      throw new HttpError(413, "Request body must be smaller than 32 KB.");
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Request body must contain valid JSON.");
  }
}

export async function handleRequest(request, response) {
  try {
    const url = new URL(request.url, "http://localhost");
    if (request.method === "GET" && url.pathname === "/api/health") {
      if (database) await database.command({ ping: 1 });
      send(response, 200, { status: database ? "ok" : "read-only", database: Boolean(database) });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/auth/me") {
      send(response, 200, {
        user: database ? await getCurrentUser(request) : null,
        accountsAvailable: Boolean(database),
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/auth/signup") {
      requireDatabase();
      const signup = validateSignup(await readJson(request));
      const passwordHash = await hashPassword(signup.password);
      const customerId = randomUUID();
      try {
        await database.collection("customers").insertOne({
          id: customerId,
          loginId: signup.loginId,
          name: signup.name,
          passwordHash,
          createdAt: new Date(),
        });
        const token = await createSession(customerId);
        send(response, 201, {
          user: { id: customerId, name: signup.name, loginId: signup.loginId },
        }, { "Set-Cookie": sessionCookie(token) });
      } catch (error) {
        if (error.code === 11000) {
          throw new HttpError(409, "An account with this email already exists. Log in instead.");
        }
        throw error;
      }
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/auth/login") {
      requireDatabase();
      const credentials = validateLogin(await readJson(request));
      const customer = await database.collection("customers").findOne({ loginId: credentials.loginId });
      if (!customer) {
        await hashPassword(credentials.password);
      }
      const passwordMatches = customer
        ? await verifyPassword(credentials.password, customer.passwordHash)
        : false;
      if (!passwordMatches) {
        throw new HttpError(401, "Email or password is incorrect.");
      }

      const token = await createSession(customer.id);
      send(response, 200, {
        user: { id: customer.id, name: customer.name, loginId: customer.loginId },
      }, { "Set-Cookie": sessionCookie(token) });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/auth/password-reset-requests") {
      requireDatabase();
      const { loginId } = validatePasswordResetRequest(await readJson(request));
      if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
        throw new HttpError(503, "Password recovery email is not configured. Set SMTP_USER and SMTP_PASSWORD in server/.env.");
      }
      const resetBaseUrl = getPasswordResetBaseUrl();
      const customer = await database.collection("customers").findOne({ loginId });
      if (customer) {
        const resetTokens = database.collection("password_reset_tokens");
        const now = new Date();
        const recentlyRequested = await resetTokens.findOne({
          customerId: customer.id,
          createdAt: { $gt: new Date(now.getTime() - 5 * 60 * 1000) },
        });
        if (!recentlyRequested) {
          await resetTokens.deleteMany({ customerId: customer.id });
          const token = createSessionToken();
          const tokenHash = hashSessionToken(token);
          await resetTokens.insertOne({
            tokenHash,
            customerId: customer.id,
            createdAt: now,
            expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
          });
          const resetUrl = new URL("/reset-password", resetBaseUrl);
          resetUrl.hash = new URLSearchParams({ token }).toString();
          void sendPasswordResetEmail({
            name: customer.name,
            email: customer.loginId,
            resetUrl: resetUrl.toString(),
          }).catch(async (error) => {
            console.error("Could not send a password reset email:", error);
            try {
              await resetTokens.deleteOne({ tokenHash });
            } catch (cleanupError) {
              console.error("Could not remove the undelivered password reset token:", cleanupError);
            }
          });
        }
      }
      send(response, 200, {
        message: "If an account exists for that email, password reset instructions will be sent shortly.",
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/auth/password-resets") {
      requireDatabase();
      const { token, password } = validatePasswordReset(await readJson(request));
      const resetTokens = database.collection("password_reset_tokens");
      const tokenHash = hashSessionToken(token);
      const now = new Date();
      const reset = await resetTokens.findOne({
        tokenHash,
        expiresAt: { $gt: now },
      });
      if (!reset) {
        throw new HttpError(400, "This password reset link is invalid or expired. Request a new one.");
      }

      const passwordHash = await hashPassword(password);
      const consumed = await resetTokens.deleteOne({
        tokenHash,
        expiresAt: { $gt: now },
      });
      if (consumed.deletedCount !== 1) {
        throw new HttpError(400, "This password reset link is invalid or expired. Request a new one.");
      }
      const update = await database.collection("customers").updateOne(
        { id: reset.customerId },
        { $set: { passwordHash, passwordUpdatedAt: now } },
      );
      if (update.matchedCount !== 1) {
        throw new HttpError(400, "This password reset link is invalid or expired. Request a new one.");
      }
      await database.collection("auth_sessions").deleteMany({ customerId: reset.customerId });
      await resetTokens.deleteMany({ customerId: reset.customerId });
      send(response, 200, { reset: true });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/auth/logout") {
      const token = getSessionToken(request);
      if (database && /^[\da-f]{64}$/i.test(token)) {
        await database.collection("auth_sessions").deleteOne({ tokenHash: hashSessionToken(token) });
      }
      send(response, 200, { loggedOut: true }, { "Set-Cookie": sessionCookie("", 0) });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/account/orders") {
      requireDatabase();
      const user = await getCurrentUser(request);
      if (!user) throw new HttpError(401, "Log in to view your order history.");
      const rows = await database.collection("order_inquiries")
        .find({ customerId: user.id })
        .sort({ createdAt: -1 })
        .toArray();
      send(response, 200, {
        orders: rows.map((order) => ({
          id: order.id,
          currency: order.currency,
          subtotal: order.subtotal,
          message: order.message,
          status: order.status,
          paymentStatus: order.paymentStatus || "pending",
          shipment: order.shipment || null,
          shipmentEvents: order.shipmentEvents || [],
          createdAt: order.createdAt.toISOString(),
          items: order.items || [],
        })),
      });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/admin/orders") {
      requireShipmentAdmin(request);
      requireDatabase();
      const rows = await database.collection("order_inquiries")
        .find({})
        .sort({ createdAt: -1 })
        .toArray();
      send(response, 200, {
        orders: rows.map((order) => ({
          id: order.id,
          name: order.name,
          email: order.email,
          currency: order.currency,
          subtotal: order.subtotal,
          paymentStatus: order.paymentStatus || "pending",
          shipment: order.shipment || null,
          shipmentEvents: order.shipmentEvents || [],
          createdAt: order.createdAt.toISOString(),
        })),
      });
      return;
    }

    const shipmentUpdateMatch = url.pathname.match(/^\/api\/admin\/orders\/([^/]+)\/shipment$/);
    if (request.method === "PUT" && shipmentUpdateMatch) {
      requireShipmentAdmin(request);
      requireDatabase();
      const orderId = shipmentUpdateMatch[1];
      const update = validateShipmentUpdate(await readJson(request));
      const orders = database.collection("order_inquiries");
      const order = await orders.findOne({ id: orderId });
      if (!order) throw new HttpError(404, "Order inquiry not found.");
      if (order.paymentStatus === "paid" && update.paymentStatus !== "paid") {
        throw new HttpError(409, "A confirmed payment cannot be changed back to pending.");
      }
      const paymentConfirmationPending =
        update.paymentStatus === "paid" && !order.paymentConfirmedAt;

      if (
        (update.shipment || paymentConfirmationPending) &&
        (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD)
      ) {
        throw new HttpError(503, "Shipment update emails are not configured. Set SMTP_USER and SMTP_PASSWORD in server/.env.");
      }

      const now = new Date();
      const changes = {
        paymentStatus: update.paymentStatus,
        shipment: update.shipment
          ? { ...update.shipment, updatedAt: now }
          : order.shipment || null,
        updatedAt: now,
      };
      const updateOperation = { $set: changes };
      if (update.shipment) {
        updateOperation.$push = {
          shipmentEvents: {
            status: update.shipment.status,
            location: update.shipment.location,
            message: update.shipment.message,
            createdAt: now,
          },
        };
      }
      await orders.updateOne({ id: orderId }, updateOperation);
      if (update.shipment || paymentConfirmationPending) {
        try {
          if (update.shipment) {
            await sendShipmentUpdateEmail({
              orderId,
              name: order.name,
              email: order.email,
              shipment: update.shipment,
              paymentConfirmed: paymentConfirmationPending,
            });
          } else {
            await sendPaymentConfirmationEmail({
              orderId,
              name: order.name,
              email: order.email,
            });
          }
        } catch (error) {
          console.error(`Could not email the customer about order update ${orderId}:`, error);
          throw new HttpError(
            502,
            `The order update was saved, but the customer notification could not be sent. Check SMTP settings and retry.`,
          );
        }
        if (paymentConfirmationPending) {
          try {
            await orders.updateOne({ id: orderId }, { $set: { paymentConfirmedAt: now } });
          } catch (error) {
            console.error(`Could not record the payment email timestamp for order ${orderId}:`, error);
            throw new HttpError(
              500,
              "The order update and customer email were completed, but the email timestamp could not be saved.",
            );
          }
        }
      }
      send(response, 200, { updated: true });
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/products") {
      if (!database) {
        send(response, 200, { products: catalog });
        return;
      }
      const rows = await database.collection("products").find({}).sort({ id: 1 }).toArray();
      send(response, 200, {
        products: rows.map((row) => ({
          id: row.id,
          cat: row.cat,
          brand: row.brand,
          name: row.name,
          detail: row.detail,
          badge: row.badge,
          price: row.price,
          oldPrice: row.oldPrice === null ? undefined : row.oldPrice,
          rating: row.rating,
          hue: row.hue,
          image: row.image,
          imageAlt: row.imageAlt,
          inStock: row.inStock,
          url: row.url ?? undefined,
        })),
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/contact") {
      requireDatabase();
      const contact = validateContact(await readJson(request));
      if (!process.env.SMTP_PASSWORD) {
        throw new HttpError(503, "Contact email is not configured. Add a Gmail App Password as SMTP_PASSWORD in server/.env.");
      }
      const result = await database.collection("contacts").insertOne({
        ...contact,
        createdAt: new Date(),
      });
      try {
        await sendContactEmail(contact);
      } catch (error) {
        console.error("Could not send contact email:", error);
        throw new HttpError(502, "Your message was saved, but the notification email could not be sent. Please contact us directly.");
      }
      send(response, 201, { messageId: String(result.insertedId) });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/order-inquiries") {
      requireDatabase();
      const inquiry = validateOrderInquiry(await readJson(request));
      const user = await getCurrentUser(request);
      if (!user) throw new HttpError(401, "Create an account or log in before placing your order inquiry.");
      if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
        throw new HttpError(503, "Manual payment request notifications are not configured. Set SMTP_USER and SMTP_PASSWORD in server/.env.");
      }
      const inquiryId = randomUUID();
      const ids = inquiry.items.map((item) => item.productId);
      const products = await database.collection("products")
        .find({ id: { $in: ids } })
        .toArray();
      const productsById = new Map(products.map((product) => [product.id, product]));
      if (productsById.size !== inquiry.items.length) {
        throw new HttpError(400, "One or more selected products are no longer available.");
      }

      let subtotal = 0;
      const orderItems = inquiry.items.map((item) => {
        const product = productsById.get(item.productId);
        if (!product.inStock) {
          throw new HttpError(409, `${product.name} is out of stock.`);
        }
        const fractionDigits = inquiry.currency === "JPY" ? 0 : 2;
        const priceScale = 10 ** fractionDigits;
        const unitPrice = Math.round(
          Number(product.price) * currencyRates[inquiry.currency] * priceScale,
        ) / priceScale;
        subtotal += unitPrice * item.quantity;
        return {
          productId: product.id,
          productName: product.name,
          unitPrice,
          quantity: item.quantity,
        };
      });

      const orderRequest = {
        id: inquiryId,
        customerId: user.id,
        name: user.name,
        email: user.loginId,
        message: inquiry.message,
        currency: inquiry.currency,
        subtotal,
        items: orderItems,
        status: "awaiting_admin_follow_up",
        paymentStatus: "pending",
        createdAt: new Date(),
      };
      await database.collection("order_inquiries").insertOne(orderRequest);
      try {
        await sendManualPaymentRequestNotification({
          requestId: inquiryId,
          name: user.name,
          email: user.loginId,
          currency: inquiry.currency,
          subtotal,
          message: inquiry.message,
          items: orderItems,
        });
      } catch (error) {
        console.error(`Could not notify the admin about payment request ${inquiryId}:`, error);
        throw new HttpError(
          502,
          `Your request was saved as ${inquiryId}, but the admin notification could not be sent. Please contact us and quote this reference.`,
        );
      }
      send(response, 201, { inquiryId });
      return;
    }

    send(response, 404, { error: "API endpoint not found." });
  } catch (error) {
    if (error instanceof HttpError) {
      send(response, error.status, { error: error.message });
      return;
    }
    console.error("API request failed:", error);
    send(response, 500, { error: "The server could not complete the request." });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  initializeDatabase()
    .then(() => {
      const server = createServer(handleRequest).listen(port, "0.0.0.0", () => {
        console.log(`Northsidebaseballequipme API listening on port ${port}`);
      });
      for (const signal of ["SIGINT", "SIGTERM"]) {
        process.once(signal, () => {
          server.close(async () => {
            try {
              await disconnectFromMongoDB();
            } catch (error) {
              console.error("Could not disconnect from MongoDB:", error);
              process.exitCode = 1;
            }
          });
        });
      }
    })
    .catch(async (error) => {
      console.error("Could not start the baseball collections API:", error);
      try {
        await disconnectFromMongoDB();
      } catch (closeError) {
        console.error("Could not disconnect from MongoDB:", closeError);
      }
      process.exitCode = 1;
    });
}
