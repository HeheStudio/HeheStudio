import Stripe from "stripe";

// Lets customers see their order without an account. Orders live in Stripe:
//   GET  ?session_id=cs_...           -> the "Thank you" page after paying
//   POST { orderNumber, email }       -> the "Track order" page
//
// To update an order, open the payment in the Stripe Dashboard and edit its
// metadata:
//   orderStatus  received | production | dispatched | delivered | cancelled
//   statusNote   any message for the customer, e.g. "Expected delivery 3 Dec"
//   trackingUrl  the courier's tracking link (https://...)
// For cutting files orders, set orderStatus to delivered once the files are emailed.
//
// The Stripe key needs "Checkout Sessions: Read" and "PaymentIntents: Read".

const PRODUCT_NAME = "HEHE Custom Shelf";
const ORDER_NUMBER = /^HD-[A-Z0-9]{8}$/;
const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
const NOT_FOUND = "We couldn't find an order with that number and email";

const STATUS_ALIASES = {
  received: "received",
  production: "production",
  inproduction: "production",
  beingmade: "production",
  dispatched: "dispatched",
  shipped: "dispatched",
  delivered: "delivered",
  cancelled: "cancelled",
  canceled: "cancelled",
  refunded: "cancelled",
};

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const httpsOnly = (url) =>
  typeof url === "string" && url.startsWith("https://") ? url : null;

const normaliseStatus = (value) =>
  STATUS_ALIASES[String(value ?? "").toLowerCase().replace(/[^a-z]/g, "")] ?? "received";

// Only what the customer needs: no full address, phone or internal notes
const summarise = async (stripe, session, paymentIntent) => {
  const { data: lines } = await stripe.checkout.sessions.listLineItems(session.id, { limit: 1 });
  const meta = { ...session.metadata, ...paymentIntent?.metadata };
  const shipping = (session.collected_information?.shipping_details ?? session.shipping_details)?.address;
  const paid = session.payment_status === "paid";

  return {
    orderNumber: meta.orderNumber ?? null,
    placedAt: session.created * 1000,
    status: paid ? normaliseStatus(meta.orderStatus) : "pending",
    statusNote: meta.statusNote ? meta.statusNote.slice(0, 500) : null,
    trackingUrl: httpsOnly(meta.trackingUrl),
    isFiles: session.metadata?.orderType === "files",
    product: lines[0]?.description ?? PRODUCT_NAME,
    details: session.metadata?.description ?? null,
    quantity: lines[0]?.quantity ?? 1,
    total: session.amount_total,
    currency: session.currency,
    designUrl: httpsOnly(session.metadata?.checkConfiguration),
    deliverTo: shipping
      ? [shipping.city, shipping.postal_code].filter(Boolean).join(", ")
      : null,
  };
};

const findBySession = async (stripe, sessionId) => {
  if (!SESSION_ID.test(sessionId)) return null;
  const session = await stripe.checkout.sessions
    .retrieve(sessionId, { expand: ["payment_intent"] })
    .catch((error) => (error.statusCode === 404 ? null : Promise.reject(error)));
  return session && summarise(stripe, session, session.payment_intent);
};

const findByNumberAndEmail = async (stripe, orderNumber, email) => {
  if (!ORDER_NUMBER.test(orderNumber) || !email) return null;

  // Stripe search can take up to a minute to include brand new payments
  const { data } = await stripe.paymentIntents.search({
    query: `metadata['orderNumber']:'${orderNumber}'`,
    limit: 1,
  });
  if (!data[0]) return null;

  const { data: sessions } = await stripe.checkout.sessions.list({
    payment_intent: data[0].id,
    limit: 1,
  });
  const session = sessions[0];
  if (session?.customer_details?.email?.trim().toLowerCase() !== email) return null;

  return summarise(stripe, session, data[0]);
};

export default async (req) => {
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    let order;

    if (req.method === "GET") {
      order = await findBySession(stripe, new URL(req.url).searchParams.get("session_id") ?? "");
    } else if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const orderNumber = String(body.orderNumber ?? "").trim().toUpperCase().replace(/\s+/g, "");
      const email = String(body.email ?? "").trim().toLowerCase();
      order = await findByNumberAndEmail(stripe, orderNumber, email);
    } else {
      return json(405, { error: "Method not allowed" });
    }

    return order ? json(200, { order }) : json(404, { error: NOT_FOUND });
  } catch (error) {
    if (error.type === "StripePermissionError") {
      console.error("The Stripe key needs Checkout Sessions: Read and PaymentIntents: Read", error.message);
    } else {
      console.error("Order lookup failed", error);
    }
    return json(500, { error: "Something went wrong, please try again or contact us" });
  }
};
