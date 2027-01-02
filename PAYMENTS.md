# Course checkout

The live endpoint is `/api/payment/live`. The separate admin sandbox at `/api/payment` uses test credentials and cannot grant real access.

## Activation

1. Complete Razorpay merchant verification and enable automatic capture. Confirm the website and merchant details in the live dashboard.
2. Configure production secrets in Vercel for `RAZORPAY_LIVE_KEY_ID`, `RAZORPAY_LIVE_KEY_SECRET`, and `RAZORPAY_LIVE_WEBHOOK_SECRET`. Use a fresh independent webhook secret. Keep the existing Supabase secret on the server.
3. With sales disabled, deploy and configure the live webhook at `https://www.aicareerwagon.in/api/payment/live` for `payment.captured` and `order.paid`. Verify delivery in the live dashboard.
4. Set `RAZORPAY_LIVE_PRICES_INR` to a JSON object mapping approved course IDs to whole rupee numbers. An empty object disables every course. Only listed courses matching the approved price are eligible. Set `RAZORPAY_LIVE_ENABLED` to `true` after confirming the sale terms, then deploy.
5. Use a verified student login to check checkout. A real payment needs separate authorization. Check the captured payment, the matching row in `live_orders`, access in `enrollments` and the learner dashboard.

## Operations

Disable new sales by setting `RAZORPAY_LIVE_ENABLED` to `false` and redeploying. Keep credentials and the webhook active for orders already issued. Disabling new sales does not cancel outstanding Razorpay orders.

A signed callback, signed webhook, or authenticated order status check can confirm a captured payment. The server fetches payment details from Razorpay before enrollment. Only the database service role can bind orders and confirm payment. Existing open orders are reused for the same student and course. A changed price is blocked for 30 minutes if a previous checkout is open.

Check Razorpay before asking a student to pay again. Reconcile refunds, disputes and chargebacks manually. This integration does not revoke existing access automatically. Never commit secrets, callback payloads or customer details.
