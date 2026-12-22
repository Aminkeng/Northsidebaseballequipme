import test from "node:test";
import assert from "node:assert/strict";
import process from "node:process";
import { createSessionToken, hashPassword, hashSessionToken, verifyPassword } from "./auth.js";
import { getMongoDBUri } from "./mongodb.js";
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

test("MongoDB connection accepts the Atlas integration environment variable", () => {
  const previousMongoUri = process.env.MONGODB_URI;
  const previousAtlasMongoUri = process.env.BASEBALL_COLLECTIONS_MONGODB_URI;
  try {
    process.env.MONGODB_URI = "";
    process.env.BASEBALL_COLLECTIONS_MONGODB_URI = "mongodb://atlas-integration.test";
    assert.equal(getMongoDBUri(), "mongodb://atlas-integration.test");

    process.env.MONGODB_URI = "mongodb://primary.test";
    assert.equal(getMongoDBUri(), "mongodb://primary.test");
  } finally {
    if (previousMongoUri === undefined) {
      delete process.env.MONGODB_URI;
    } else {
      process.env.MONGODB_URI = previousMongoUri;
    }
    if (previousAtlasMongoUri === undefined) {
      delete process.env.BASEBALL_COLLECTIONS_MONGODB_URI;
    } else {
      process.env.BASEBALL_COLLECTIONS_MONGODB_URI = previousAtlasMongoUri;
    }
  }
});

test("Vercel API rewrite serves the health endpoint", async () => {
  const previousMongoUri = process.env.MONGODB_URI;
  const previousAtlasMongoUri = process.env.BASEBALL_COLLECTIONS_MONGODB_URI;
  process.env.MONGODB_URI = "";
  delete process.env.BASEBALL_COLLECTIONS_MONGODB_URI;
  try {
    const { default: handler } = await import("../api/index.js");
    const response = {
      writeHead(status, headers) {
        this.statusCode = status;
        this.headers = headers;
      },
      end(body) {
        this.body = body;
      },
    };

    await handler({
      method: "GET",
      url: "/api/index?path=health",
      query: { path: "health" },
      headers: {},
    }, response);
    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), { status: "read-only", database: false });
  } finally {
    if (previousMongoUri === undefined) {
      delete process.env.MONGODB_URI;
    } else {
      process.env.MONGODB_URI = previousMongoUri;
    }
    if (previousAtlasMongoUri === undefined) {
      delete process.env.BASEBALL_COLLECTIONS_MONGODB_URI;
    } else {
      process.env.BASEBALL_COLLECTIONS_MONGODB_URI = previousAtlasMongoUri;
    }
  }
});

test("passwords are stored as salted hashes and session tokens are hashed", async () => {
  const password = "a-very-long-password";
  const encoded = await hashPassword(password);
  assert.notEqual(encoded, password);
  assert.match(encoded, /^[\da-f]{32}:[\da-f]{128}$/);
  assert.equal(await verifyPassword(password, encoded), true);
  assert.equal(await verifyPassword("a-different-password", encoded), false);

  const token = createSessionToken();
  assert.match(token, /^[\da-f]{64}$/);
  assert.notEqual(hashSessionToken(token), token);
});

test("signup stores a normalized email login ID and enforces password length", () => {
  assert.deepEqual(
    validateSignup({ name: " Hana ", email: "HANA@example.com", password: "a-very-long-password" }),
    { name: "Hana", loginId: "hana@example.com", password: "a-very-long-password" },
  );
  assert.throws(
    () => validateSignup({ name: "Hana", email: "hana@example.com", password: "short" }),
    (error) => error instanceof HttpError && error.status === 400,
  );
});

test("login validates and normalizes the email-based login ID", () => {
  assert.deepEqual(
    validateLogin({ email: "HANA@example.com", password: "a-very-long-password" }),
    { loginId: "hana@example.com", password: "a-very-long-password" },
  );
});

test("password reset requests normalize email and validate reset token and new password", () => {
  assert.deepEqual(
    validatePasswordResetRequest({ email: "CUSTOMER@example.com" }),
    { loginId: "customer@example.com" },
  );
  assert.deepEqual(
    validatePasswordReset({
      token: "a".repeat(64),
      password: "a-new-long-password",
    }),
    { token: "a".repeat(64), password: "a-new-long-password" },
  );
  assert.throws(
    () => validatePasswordReset({ token: "not-a-token", password: "a-new-long-password" }),
    (error) => error instanceof HttpError && error.status === 400,
  );
  assert.throws(
    () => validatePasswordReset({ token: "a".repeat(64), password: "short" }),
    (error) => error instanceof HttpError && error.status === 400,
  );
});

test("valid contact messages are trimmed and emails normalized", () => {
  assert.deepEqual(
    validateContact({ name: "  Hana  ", email: "HANA@example.com", message: " Hello " }),
    { name: "Hana", email: "hana@example.com", message: "Hello" },
  );
});

test("valid contact messages require message text", () => {
  assert.throws(
    () => validateContact({ name: "Hana", email: "hana@example.com", message: "" }),
    HttpError,
  );
});

test("contact messages reject malformed or oversized fields", () => {
  assert.throws(
    () => validateContact({ name: "Hana", email: "not-an-email", message: "Hello" }),
    (error) => error instanceof HttpError && error.status === 400,
  );
  assert.throws(
    () => validateContact({ name: "x".repeat(101), email: "hana@example.com", message: "Hello" }),
    HttpError,
  );
});

test("order inquiry validates quantities and supported currency", () => {
  assert.deepEqual(
    validateOrderInquiry({
      currency: "JPY",
      items: [{ productId: 7, quantity: 2 }],
    }),
    {
      message: "",
      currency: "JPY",
      items: [{ productId: 7, quantity: 2 }],
    },
  );
  assert.throws(
    () => validateOrderInquiry({
      name: "Hana",
      email: "hana@example.com",
      currency: "USD",
      items: [{ productId: 7, quantity: 1001 }],
    }),
    HttpError,
  );
  assert.throws(
    () => validateOrderInquiry({
      name: "Hana",
      email: "hana@example.com",
      currency: "CAD",
      items: [{ productId: 7, quantity: 1 }],
    }),
    HttpError,
  );
});

test("order inquiry rejects repeated products and empty orders", () => {
  const base = { currency: "USD" };
  assert.throws(() => validateOrderInquiry({ ...base, items: [] }), HttpError);
  assert.throws(
    () => validateOrderInquiry({
      ...base,
      items: [{ productId: 7, quantity: 1 }, { productId: 7, quantity: 2 }],
    }),
    HttpError,
  );
});

test("shipment updates require real tracking details after payment", () => {
  assert.deepEqual(
    validateShipmentUpdate({ paymentStatus: "paid" }),
    { paymentStatus: "paid", shipment: null },
  );
  assert.deepEqual(
    validateShipmentUpdate({
      paymentStatus: "paid",
      carrier: "  UPS ",
      trackingNumber: "  TRACK-123 ",
      status: "in_transit",
      location: "Chicago",
      message: "On the way",
      estimatedDelivery: "2026-12-20",
    }),
    {
      paymentStatus: "paid",
      shipment: {
        carrier: "UPS",
        trackingNumber: "TRACK-123",
        status: "in_transit",
        location: "Chicago",
        message: "On the way",
        estimatedDelivery: "2026-12-20",
      },
    },
  );
  assert.throws(
    () => validateShipmentUpdate({
      paymentStatus: "paid",
      carrier: "UPS",
      trackingNumber: "",
    }),
    (error) => error instanceof HttpError && error.status === 400,
  );
  assert.throws(
    () => validateShipmentUpdate({
      paymentStatus: "paid",
      carrier: "UPS",
      trackingNumber: "TRACK-123",
      status: "random",
    }),
    HttpError,
  );
  assert.throws(
    () => validateShipmentUpdate({
      paymentStatus: "paid",
      carrier: "UPS",
      trackingNumber: "TRACK-123",
      status: "in_transit",
      estimatedDelivery: "2026-02-31",
    }),
    HttpError,
  );
});
