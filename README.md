This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Cloudflare Workers

Primary deployment target, via the [OpenNext Cloudflare adapter](https://opennext.js.org/cloudflare):

```bash
npm run cf:deploy
```

Requires `wrangler login` once, and the three secrets set via `wrangler secret put KV_REST_API_URL`, `wrangler secret put KV_REST_API_TOKEN`, `wrangler secret put OPENAI_API_KEY`. Config lives in `wrangler.jsonc` and `open-next.config.ts`. Use `npm run cf:preview` to build and test locally before deploying.

## Deploy on Vercel (fallback)

The project also still deploys to the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) with no extra config — kept as a backup environment.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
