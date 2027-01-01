import Stripe from "stripe";
import { randomInt } from "node:crypto";
import productsData from "../../src/components/productsData.js";

// Creates a Stripe Checkout for a shelf configured in the ShapeDiver App Builder.
// The price comes from the App Builder "Add to cart" action in the browser, so it
// is only checked against MIN_PRICE/MAX_PRICE here. Review each order with the
// "Check configuration" link saved on the payment before making the shelf.

// The configurator address sent by the browser, if it's a ShapeDiver App Builder one
const configuratorUrlFrom = (value) => {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "appbuilder.shapediver.com") return null;
    url.searchParams.delete("modelStateId");
    return url.toString();
  } catch {
    return null;
  }
};
const CURRENCY = "gbp";
const SHIPPING_COUNTRIES = ["GB"];

const MIN_PRICE = Number(process.env.MIN_PRICE ?? 50);
const MAX_PRICE = Number(process.env.MAX_PRICE ?? 5000);

// Order numbers like HD-7K2M9QXA, without look-alike characters (0/O, 1/I)
const ORDER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newOrderNumber = () =>
  "HD-" +
  Array.from({ length: 8 }, () => ORDER_ALPHABET[randomInt(ORDER_ALPHABET.length)]).join("");

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  const body = await req.json().catch(() => ({}));
  const { modelStateId, imageUrl, description } = body;
  const price = Number(body.price);
  // Pages opened before productId was added don't send one; they only sold the first product
  const product = productsData.find(({ id }) => id === (body.productId ?? productsData[0].id));

  if (!product?.acceptOrders) {
    return json(400, { error: "This product can't be ordered online yet, please contact us" });
  }

  if (typeof modelStateId !== "string" || !/^[\w-]{1,100}$/.test(modelStateId)) {
    return json(400, { error: "Missing or invalid configuration" });
  }
  if (!(price >= MIN_PRICE && price <= MAX_PRICE)) {
    console.error("Price outside allowed range", { modelStateId, price });
    return json(400, { error: "This configuration can't be ordered online, please contact us" });
  }

  try {
    const origin = new URL(req.url).origin;
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    const orderNumber = newOrderNumber();
    const checkUrl = new URL(
      // Falls back to the product's first model when the browser doesn't say which was used
      configuratorUrlFrom(body.configuratorUrl) ?? product.shapediverApp.Weekly_App_URLs[0],
    );
    checkUrl.searchParams.set("modelStateId", modelStateId);
    const details = typeof description === "string" ? description.slice(0, 300) : "";
    const metadata = {
      orderNumber,
      productId: product.id,
      // Change this on the payment in the Stripe Dashboard to update what the
      // customer sees on the "Track order" page (see netlify/functions/order.mjs)
      orderStatus: "received",
      modelStateId,
      quotedPrice: price.toFixed(2),
      checkConfiguration: checkUrl.toString(),
      ...(details && { description: details }),
    };

    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          adjustable_quantity: { enabled: true, minimum: 1, maximum: 10 },
          price_data: {
            currency: CURRENCY,
            unit_amount: Math.round(price * 100),
            product_data: {
              name: product.title,
              description: details || `Configuration ${modelStateId}`,
              ...(typeof imageUrl === "string" &&
                imageUrl.startsWith("https://") && { images: [imageUrl] }),
            },
          },
        },
      ],
      shipping_address_collection: { allowed_countries: SHIPPING_COUNTRIES },
      phone_number_collection: { enabled: true },
      custom_text: {
        submit: {
          message: `Your order number is ${orderNumber}. You can track your order at ${new URL(origin).host}/orders with this number and your email.`,
        },
      },
      metadata,
      payment_intent_data: { metadata, description: `${orderNumber} · ${product.title}` },
      success_url: `${origin}/order/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/`,
    });

    return json(200, { id: checkout.id, url: checkout.url });
  } catch (error) {
    console.error("Checkout failed", error);
    return json(500, { error: "Checkout failed, please try again" });
  }
};
