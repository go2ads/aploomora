# AP Loomora – Flipkart-style gift hamper storefront

## Included in this build
- Flipkart-inspired blue header/navigation and white/light-grey storefront surfaces
- AP Loomora gift hampers only
- Home page, occasion categories, featured products
- Product listing with category, price filters and sorting
- Product detail page
- Wishlist and cart with quantity controls
- Buy Now direct checkout and cart checkout
- Delivery address form
- Online payment / COD selection UI
- COD demo order creation
- Admin demo dashboard: add/edit/delete products and update locally stored order status
- Responsive layout: 2 product columns on mobile, 5 on desktop
- Rounded yellow/orange family buttons

## Preview locally
Extract the ZIP and open `index.html` in a browser. For best results use VS Code Live Server or any static local server.

## Demo admin
Open the Admin link in the footer.
Demo password: `loomora123`
This is only a local preview gate, NOT secure authentication.

## Important production requirements
This project is a front-end demonstration. Data is stored in the current browser's localStorage; it is not shared between devices or customers. It does not yet have a secure live backend, customer accounts, real inventory, real payment processing, webhook verification, email/SMS notifications or shipping integrations.

Before accepting real customer orders:
1. Create Firebase project and Firestore database.
2. Add Firebase Authentication for customers and admin roles.
3. Move products, inventory, addresses and orders into Firestore with strict security rules.
4. Upload product images to Firebase Storage with admin-only write permissions.
5. Build trusted server-side endpoints (e.g. Firebase Cloud Functions) to create Razorpay orders.
6. Verify Razorpay signatures server-side and validate signed webhooks before marking orders paid.
7. Enable COD only after you configure shipping, serviceability, COD confirmation and fraud controls.
8. Add privacy policy, terms, shipping, cancellation, returns/refund and contact pages.
9. Test in Razorpay test mode before going live.

Never put Razorpay Key Secret, service account credentials or admin passwords in browser code.

## Firebase connection (initial integration)

This version connects the AP Loomora admin sign-in to Firebase Email/Password Authentication and syncs product records to Cloud Firestore. The authorised admin email is `aploomora@gmail.com`.

### Required Firestore Security Rules

After opening Firebase Console → Firestore Database → Rules, replace the rules with the following and Publish:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isStoreAdmin() {
      return request.auth != null
        && request.auth.token.email == 'aploomora@gmail.com'
        && request.auth.token.email_verified == true;
    }
    match /products/{productId} {
      allow read: if true;
      allow create, update, delete: if isStoreAdmin();
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

The admin account must have a verified email. If it is not verified, use Firebase Authentication → Users to send a verification email, then verify it before signing in.

### Current limitations

- Product text/details sync to Firestore. Existing local demo products remain in browser storage until saved from the admin panel; save each product to sync it.
- Product images selected in the current admin panel are compressed into browser-local data URLs. They are intentionally not uploaded to Firestore because Firestore is not an image-storage service and documents have size limits. Image hosting (e.g. Cloudinary with a restricted upload preset) must be configured separately before product photos sync across devices.
- Orders, cart, wishlist and customer reviews are still browser-local and are not yet connected to Firestore.
- Firebase Storage is not enabled because the current Firebase project shows a Blaze billing requirement. No billing upgrade is performed by this package.
- Online payments are not integrated. Do not accept live payments until a secure payment backend is implemented.

Serve the folder through a web server (for example GitHub Pages or a local development server); do not rely on opening `index.html` directly as a `file://` URL for Firebase module imports.
