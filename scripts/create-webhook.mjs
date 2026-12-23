// Registers the Connect webhook in Stripe. Run it once per deployed site:
//
//   node --env-file=.env.local scripts/create-webhook.mjs
//
// The address comes from NEXT_PUBLIC_APP_URL, or from an argument:
//
//   node --env-file=.env.local scripts/create-webhook.mjs https://your-app.vercel.app

import Stripe from "stripe";

const WEBHOOK_PATH = "/api/stripe/webhook";

function fail(message) {
  console.error(message);
  process.exit(1);
}

const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
if (!secretKey) fail("Set STRIPE_SECRET_KEY in .env.local first.");

const address = (process.argv[2] ?? process.env.NEXT_PUBLIC_APP_URL ?? "").trim();
if (!address) {
  fail(
    "Set NEXT_PUBLIC_APP_URL in .env.local, or pass the address of your site:\n" +
      "  node --env-file=.env.local scripts/create-webhook.mjs https://your-app.vercel.app",
  );
}

let url;
try {
  url = new URL(WEBHOOK_PATH, address);
} catch {
  fail(`"${address}" is not a full address, such as https://your-app.vercel.app.`);
}
if (url.protocol !== "https:" || url.hostname === "localhost") {
  fail(
    `Stripe cannot reach ${url.origin}. Use the https address of your deployed site.\n` +
      "To test on this computer, run:\n" +
      `  stripe listen --forward-connect-to localhost:3000${WEBHOOK_PATH}`,
  );
}

const stripe = new Stripe(secretKey);

try {
  for await (const endpoint of stripe.webhookEndpoints.list({ limit: 100 })) {
    if (endpoint.url === url.href) {
      fail(
        `A webhook for ${url.href} already exists (${endpoint.id}).\n` +
          "Find its signing secret in the Stripe dashboard under Developers > Webhooks,\n" +
          "or delete it there and run this script again.",
      );
    }
  }

  const endpoint = await stripe.webhookEndpoints.create({
    url: url.href,
    // Payments happen on the sellers' accounts, so listen to connected accounts.
    connect: true,
    enabled_events: ["checkout.session.completed", "account.updated"],
    // Match the version this app's SDK was written for.
    api_version: Stripe.API_VERSION,
    description: "Mini-Marketplace orders and seller status",
  });

  console.log(`Created ${endpoint.livemode ? "LIVE" : "test"} webhook ${endpoint.id}`);
  console.log(`  ${endpoint.url}\n`);
  console.log("Stripe shows this secret only once. Add it in Vercel, then redeploy:\n");
  console.log(`STRIPE_WEBHOOK_SECRET=${endpoint.secret}`);
} catch (error) {
  fail(`Stripe refused the request: ${error.message}`);
}
