# AI Career Wagon

Working plan for aicareerwagon.in. The proposed first release sells self-paced courses in INR. Course titles, prices, languages, access terms, refund rules and brand assets need owner input before publication.

## First student journey

1. Browse without signing in. Search by topic and filter by language, level and price.
2. Open a course. Show outcomes, a sample project, prerequisites, instructor, curriculum, preview lesson, duration, access terms, total price and refund policy. Keep the purchase button visible on mobile.
3. Sign in with email or Google and return to the selected course. Existing students see Continue learning. Show the account receiving access before payment.
4. Pay through Razorpay. During verification, show the order reference and a status check. Avoid prompting another payment while confirmation is pending.
5. Land on the first lesson. Return visits open My learning with the last position, next lesson, progress and certificates.

## Pages and features

| Area | First release | Later additions |
| --- | --- | --- |
| Home | Clear promise, featured courses, project examples, instructor introduction, FAQ | Personalized suggestions and learning paths |
| Store | Catalog, course detail, preview, checkout, order history, support and policy pages | Bundles, coupons, gift purchases, subscriptions |
| Classroom | Responsive player, chapters, captions when supplied, speed controls, resume, private notes, bookmarks, downloads for approved resources | Searchable transcripts, timestamped discussions, scheduled content, multilingual captions |
| Assessment | Auto-graded quizzes, retry feedback, progress and verifiable completion certificates | Graded projects, rubrics, portfolios and peer review |
| Admin | Course drafts, publish controls, module ordering, Bunny video selection, quiz editor, student lookup, payments, enrollments, sales and completion reports | Instructor roles, cohort attendance, live sessions, reminders and advanced analytics |
| Community and AI | Student support and moderated course reviews | Lesson-grounded tutor with citations, practice questions and mentor Q&A |

## Platform

- Private GitHub repository. Use Next.js App Router, TypeScript and Tailwind on Vercel. Run type checks, tests and a production build before merging.
- Supabase Auth and Postgres with versioned migrations. Separate public catalog data from protected lesson content. Store private files in restricted storage with expiring download links.
- Public routes include /courses, /courses/[slug] and /verify/[code]. Require login for /learn, /orders and /account. Check admin role on every privileged action.
- Main records include profiles, roles, courses, modules, lessons, resources, orders, payments, webhook events, enrollments, lesson progress, notes, bookmarks, quizzes, attempts, certificates, reviews and admin audit logs.
- Apply [row-level security](https://supabase.com/features/row-level-security) to student data. Students may read their own orders and manage their own notes. Only trusted server actions may grant access, assign roles, grade attempts or issue certificates. Keep answer keys private.

## Checkout and playback contract

1. POST /api/orders authenticates the student, checks existing access, reads the published price from Postgres and stores the Razorpay order ID against student, course, amount in paise and currency. Reuse valid pending orders.
2. POST /api/payments/verify validates the [checkout signature](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps) using the stored order ID. Fetch the payment from Razorpay and match order, amount and currency. Require captured status.
3. POST /api/webhooks/razorpay validates the [raw request signature](https://razorpay.com/docs/webhooks/validate-test/) and deduplicates event IDs. Both paths call the same database transaction to record payment and grant access once. Unique provider payment IDs and a unique student/course enrollment prevent duplicates.
4. Reconcile pending orders if the student closes checkout or notifications fail. Flag duplicate charges for review. Record refunds and disputes separately. A late capture notification must never reactivate a refunded purchase. Agree on partial refund and revocation rules before launch.
5. GET /api/lessons/[id]/playback checks the session, lesson membership and current enrollment on each request, except for designated previews. Return an expiring [Bunny embed URL](https://bunny.net/docs/stream/token-authentication) with private, no-store caching. Enable token enforcement and restrict embedding to approved domains. Signed links cannot prevent screen recording.

## Delivery and release checks

1. Review mobile and desktop prototypes for home, course detail, payment status, student dashboard, player and admin. Use clearly labeled sample content.
2. Create a private GitHub repo, Vercel preview and isolated Supabase test environment. Implement authentication, a publishable course and protected lessons.
3. Connect Razorpay test mode and Bunny. Test successful payment, failure, cancellation, forged callback, wrong amount, duplicate and delayed events, browser closure, refund, expired token and access by another student.
4. Add progress, assessment, certificates, reporting and support. Test resume across devices, keyboard navigation, mobile checkout, caption controls and low-bandwidth playback.
5. Load approved content, business details and policies. Verify transactional emails, backups, error alerts and recovery. Store secrets only in local ignored environment files and provider secret settings. Separate preview and production credentials.
6. Connect aicareerwagon.in and www using Vercel's project-specific records at GoDaddy. Preserve email records, verify HTTPS and redirects, and test production with owner approval before taking public orders.
