# Ahh Translate

Ezra Tsige’s translation services site and Amharic guide are packaged for Cloudflare Pages.
The project uses Node.js 22, static pages and a single Pages Function at `/api/inquiry`.

## Launch on Cloudflare Pages

1. Create a [Formspree form](https://formspree.io/) with email notifications going to
   `ezrayit@gmail.com`. Verify that inbox. Copy only the ID after `https://formspree.io/f/`
   from the integration tab. Use a form that accepts JSON submissions without an interactive
   CAPTCHA. The Pages Function includes the site's origin as the referrer. If you enable
   **Restrict to Domain** in Formspree, enter the production hostname (for example,
   `ahh-translate.pages.dev`) without a protocol or path.
2. Put the project in a GitHub or GitLab repository. Include `src/`, `functions/`,
   `test/`, `build.js`, `package.json`, `wrangler.jsonc` and `.gitignore`. The build creates
   `dist/` from scratch on a clean checkout. Keep local environment files private.
3. In Cloudflare Workers & Pages create a **Pages** project by connecting that repository.
   Use these build settings.

   | Setting | Value |
   | --- | --- |
   | Project name | `ahh-translate` |
   | Production branch | `main` or your repository's default branch |
   | Framework preset | None |
   | Root directory | Repository root |
   | Build command | `npm run build` |
   | Build output directory | `dist` |

4. In **Settings → Variables and Secrets**, add the production secret
   `FORMSPREE_FORM_ID` with the ID from step 1. Redeploy after setting it. For previews,
   leave it unset or use a separate test form. Without it, inquiries return a delivery
   warning and visitors can still contact Ezra by email or WhatsApp.
5. Open the assigned Pages address. Submit a short test inquiry, check Formspree’s Inbox
   and Spam tabs and Gmail, and confirm Reply uses the visitor’s address. Formspree can
   accept a submission and filter it before sending a notification. Check `/amharic#number-converter`,
   `/privacy`, a missing page and `/sitemap.xml` on the live hostname.

The project name is a proposed address. If it is taken, change `name` in `wrangler.jsonc`
to the chosen Pages project name before deploying. The build uses the stable Pages host from
`CF_PAGES_URL` when available. For a custom domain or a different assigned hostname, set the
build variable `SITE_URL` to the full HTTPS origin and rebuild. Check the canonical URLs,
social image, robots file and sitemap after changing domains.

## Deploy from a terminal instead

Extract the project first. From its root, run these commands for a new project.
When prompted for the secret, paste only the Formspree form ID.

```sh
npm test
npx wrangler@4 login
npx wrangler@4 pages project create ahh-translate --production-branch main
npx wrangler@4 pages secret put FORMSPREE_FORM_ID --project-name ahh-translate
npx wrangler@4 pages deploy dist --project-name ahh-translate --branch main
```

Use Git integration or Wrangler so Cloudflare compiles the root `functions/` directory.
Uploading the static folder through dashboard drag and drop leaves the form endpoint out.
See [Cloudflare Pages uploads](https://developers.cloudflare.com/pages/get-started/direct-upload/),
[Pages secrets](https://developers.cloudflare.com/pages/functions/bindings/#secrets) and
[Formspree reply addresses](https://help.formspree.io/articles/building-your-form/email-reply-to-address).

## Development and maintenance

- Edit `src/` and run `npm run build` to regenerate the upload directory.
  The build has no package dependencies. Use `npm run dev` to preview through Wrangler.
  Opening files directly skips routing and the inquiry function.
- `npm test` rebuilds and runs local tests with simulated delivery. For a live local test,
  create an ignored `.dev.vars` with `FORMSPREE_FORM_ID=your_form_id` and restart Wrangler.
  Successful submissions to a configured form send real messages.
- The inquiry endpoint accepts same-origin URL-encoded POSTs, validates fields and forwards
  only name, reply email, service, languages and message. The site has no inquiry database.
  Review Formspree and Gmail retention settings and the privacy page before launch.
- The three testimonials, portraits and illustrative examples were approved by the site
  owner. The samples remain labeled illustrative. No analytics were added.
- The original Noto Sans Ethiopic font and SIL Open Font License are in `src/assets/`.
  The deployment includes the compressed WOFF2 and license.
