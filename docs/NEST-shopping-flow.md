# NEST shopping flow

## Release checks

Build the client and restart the API together. Old open tabs should refresh because the browser now sends product IDs, finishes and quantities to the payment endpoint. The server calculates the amount and returns the gateway order. No catalog reseed is needed.

- Use a supported Node runtime with MongoDB. Run `npm install --include=dev`, then `npm run build` and `npm start`.
- For the complete API suite, set `TEST_MONGO_URI` to an isolated, disposable MongoDB replica-set database and run `npm test`. The suite drops that database on completion. The transaction test skips on standalone MongoDB.
- Previous browser storage combined customer details with anonymous bags. On first load the app discards that unscoped cache. Existing server carts stay intact. New guest bags persist only product lines. Signing out or reloading clears any checkout address draft. The profile address book is separate.
- The product's catalog finish name identifies each variant. Inventory is shared across finishes. Keep finish names unique per product. If an old finish becomes unavailable, remove that line and select a current finish.

## Browser checks

1. At 320 and 390 px wide, check that Catalog and Account fit the top bar. Follow Collections → Electronics → Sony. Back twice should show the shelf and then the homepage. Forward twice should restore Sony.
2. Disable WebGL, then separately block a model request. Product photos, blueprints and buying controls should still work.
3. Select Platinum Silver and add one ₹349 item. Expect ₹62.82 GST and ₹49 shipping, for ₹460.82 in the drawer, full bag and checkout. At a ₹999 subtotal, delivery should be free.
4. Proceed from the guest bag through registration or sign-in. Confirm that checkout resumes with the chosen finish. Use dummy data for a demo order and check the order history. Sign out, then check a second account for a blank delivery form.

### Scroll position on mobile and desktop

- As a guest, scroll down the full bag and select Proceed to Checkout. Repeat from the bag drawer while the archive is scrolled to Collections. Sign-in should start at the top with the Welcome back heading in view. After sign-in or registration, checkout should also start at the top.
- Open a product near the end of the catalog. Its page should start at the top. Back should restore the catalog position and Forward should return to the product. Repeat with a footer link to a short page such as Shipping Rates.
- A new search or a catalog link in the footer should open at the top. Toggling the inline 3D Only filter or opening and closing collection and product sheets should keep your place.

## Razorpay sandbox

Use **test keys only**. Cash on delivery and other demo choices work without Razorpay. The gateway flow needs transactions on a MongoDB replica set or sharded cluster, with unique indexes enabled on PaymentIntent.

1. Configure `RAZORPAY_KEY_ID` (prefix `rzp_test_`) and `RAZORPAY_KEY_SECRET` in the service environment. Keep real credentials out of Git.
2. In the Razorpay test dashboard, configure `payment.captured` for `https://nest-store-3hik.onrender.com/api/payment/webhook` or the equivalent URL on your deployment. Give it a separate signing secret and set the same value as `RAZORPAY_WEBHOOK_SECRET` on the service.
3. Use automatic capture in test mode. Confirm that a captured test payment creates one paid order. Redeliver the event and confirm the order count and stock are unchanged. Also try closing the popup and completing payment with the browser closed before confirmation.
4. The API reserves stock for 15 minutes. Cancellation releases it, and cleanup runs at startup and once a minute while the service runs. If capture arrives after release, the server tries to reserve stock again. Check PaymentIntent records in the `review` state for late captures without stock. Reconcile those with the provider manually. No automatic refund is issued.

[Checkout verification](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) and [webhook validation](https://razorpay.com/docs/webhooks/validate-test/) describe the two signatures. The integration tests use a simulated provider. Run a provider sandbox check before relying on the integration.

## Static entry for a sleeping service

The original web service can still display Render's wake-up page on a direct visit. A free service can [spin down after inactivity](https://render.com/docs/free). A server code change cannot bypass that response.

The optional static preview in `render.yaml` shows all 36 products without waiting for the API. For an existing manually configured service, create a separate Render Static Site from this branch using build command `node scripts/build-preview.mjs`, publish directory `preview-dist` and `STOREFRONT_URL` set to the deployed store origin. Share that static URL as the portfolio entry. The preview checks readiness during a visit. It never handles checkout or authentication. Rebuild it when the product manifest changes.

The generated HTML is self-contained. Opening the file locally skips the network readiness check. To eliminate idle sleep at the original web-service address itself, choose always-on hosting separately. The blueprint leaves the current web service on its free plan.
