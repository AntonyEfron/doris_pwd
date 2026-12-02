# Doris — E-commerce PWA

React + Vite progressive web app for the Doris fashion brand.

## Features
- Home (hero, trending tabs, promo, collections), Shop (filter, search, sort), Product detail (size picker), Wishlist, Cart drawer, demo Checkout
- Installable PWA: web manifest, service worker (offline app shell), icons
- Cart and wishlist persisted in localStorage
- Responsive: desktop header, mobile bottom nav

## Develop
```bash
npm install
npm run dev
```

## Build
```bash
npm run build && npm run preview
```

## Customise
- Products live in `src/data.js`. Add an `image` URL to any product to replace the placeholder artwork.
- Checkout is a demo (no payment). Plug in Stripe/Razorpay in `src/pages/Checkout.jsx`.

## Deploy
Import the repo in Vercel (framework preset: Vite). `vercel.json` handles SPA routing.
