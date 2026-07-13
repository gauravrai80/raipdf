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

## Rate Limiting

API rate-limit thresholds are configured with environment variables:

```bash
RATE_LIMIT_AUTH_IP_LIMIT=20
RATE_LIMIT_AUTH_IP_WINDOW_MS=60000
RATE_LIMIT_AUTH_IP_BACKOFF_BASE_MS=2000
RATE_LIMIT_AUTH_IP_BACKOFF_FACTOR=2
RATE_LIMIT_AUTH_IP_BACKOFF_MAX_MS=300000

RATE_LIMIT_AUTH_ACCOUNT_LIMIT=5
RATE_LIMIT_AUTH_ACCOUNT_WINDOW_MS=900000
RATE_LIMIT_AUTH_ACCOUNT_BACKOFF_BASE_MS=5000
RATE_LIMIT_AUTH_ACCOUNT_BACKOFF_FACTOR=2
RATE_LIMIT_AUTH_ACCOUNT_BACKOFF_MAX_MS=900000

RATE_LIMIT_PUBLIC_LIMIT=30
RATE_LIMIT_PUBLIC_WINDOW_MS=60000

RATE_LIMIT_PUBLIC_READ_LIMIT=120
RATE_LIMIT_PUBLIC_READ_WINDOW_MS=60000

RATE_LIMIT_AUTHENTICATED_LIMIT=180
RATE_LIMIT_AUTHENTICATED_WINDOW_MS=60000
```

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
