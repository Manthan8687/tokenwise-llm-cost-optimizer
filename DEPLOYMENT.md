# Live website deployment

## Recommended: Vercel
1. Create a GitHub repository and push this project.
2. Sign in to Vercel and choose **Add New → Project**.
3. Import the repository. Framework should be detected as Next.js.
4. Add environment variables:
   - `NEXT_PUBLIC_APP_URL` = your production URL
   - `OPENAI_API_KEY` and optional `OPENAI_MODEL` for AI intake
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` for report storage
   - `RESEND_API_KEY` and `RESEND_FROM` for transactional email
5. Deploy. Test the public URL in an incognito browser and on mobile.
6. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` locally before pushing.

## Supabase
Create a project, open SQL Editor, run `supabase/schema.sql`, and copy the project URL and service-role key into Vercel environment variables. The service-role key must never be prefixed with `NEXT_PUBLIC_`.

## Resend
Verify a sending domain, create an API key and set `RESEND_FROM` to an address on that domain. Without Resend, report saving still works but email delivery is skipped.

## Before sharing with the recruiter
- Add real screenshots and a short demo video to README.
- Verify all model IDs and prices in `PRICING_SOURCES.md`; remove placeholders.
- Add 3 genuine customer conversations.
- Replace template build-log and retro entries with real evidence.
- Check the deployed Lighthouse mobile scores against the brief (Performance 85+, Accessibility 90+, Best Practices 90+).
- Confirm a unique share URL opens without displaying email/company.
- Ensure the public intake endpoint has a shared rate limiter and a provider-enforced $5/day spend cap.
