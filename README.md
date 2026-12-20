# AP Loomora E-commerce Starter

A responsive storefront starter with an Amazon/Flipkart-inspired shopping flow and AP Loomora's ivory/maroon brand styling.

## Included
- Responsive home page, category filters, search and sorting
- Gift-hamper-only product cards in a two-column grid, with Add to Cart and Buy Now
- Cart quantity controls and wishlist (saved in browser localStorage)
- Checkout address form UI
- Rounded yellow/orange-family buttons
- No external UI framework required

## Run locally
Open `index.html` in a browser, or use VS Code Live Server.

## Important: before accepting real orders/payments
This is a front-end starter, not a production-ready payment-enabled store. It currently uses sample products and browser localStorage. It does NOT securely save orders, authenticate customers, verify payments, or provide a real admin panel.

To launch:
1. Create a Firebase project.
2. Configure Firebase Authentication for customer/admin sign-in.
3. Create Firestore collections for products, orders, customers and inventory. Add strict Firestore security rules.
4. Use Firebase Storage for product images with authenticated admin-only upload permissions.
5. Add a trusted server environment (Firebase Cloud Functions or another backend) to create Razorpay orders using secret keys.
6. Verify Razorpay payment signatures on the server and process signed webhooks before marking an order paid.
7. Never put Razorpay Key Secret or Firebase service-account credentials in browser JavaScript.
8. Add shipping, cancellation, refund, privacy, terms and contact information.
9. Test payment success, failure, duplicate webhook, stock race and refund scenarios in Razorpay test mode before going live.

## Customise sample products
Edit the gift-hamper `products` array near the top of `app.js`. Add image URLs in each product's `image` property. Use images you own or have permission to use.

## Brand palette
- Maroon: `#762B3A`
- Ivory: `#FFFDF9`
- Rose: `#F3E9E7`
- Charcoal: `#282323`
- Add to Cart yellow: `#F6C453`
- Buy Now orange: `#E99A48`
- Checkout burnt orange: `#D98235`
