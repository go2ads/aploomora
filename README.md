# AP Loomora – Firebase product sync update

## What changed in this update
- Public storefront now subscribes to Firestore products on every device, not only after Admin login.
- Firestore changes update Home and Product Listing live on desktop and mobile.
- Admin product form now includes a hosted HTTPS image URL field.
- Product text/details sync to Firestore.
- Local gallery file selection remains a local preview only until an image-hosting service is configured. Image bytes are never written into Firestore.

## Firestore Rules
In Firebase Console → Firestore Database → Rules, use rules that allow public product reads and only the authorised admin email to write products:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /products/{productId} {
      allow read: if true;
      allow create, update, delete: if request.auth != null
        && request.auth.token.email == "aploomora@gmail.com";
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

Publish the rules. Do not use open test-mode rules.

## Product images
Firebase Storage currently requests a Blaze billing upgrade in this Firebase project, so this build does not upload files to Firebase Storage.
To make product photos visible on all devices, configure an image host such as Cloudinary and paste the resulting HTTPS image URL into **Hosted product image URL** when adding/editing a product. The file picker only previews a local image and is not cross-device storage.

## Test
1. Publish the Firestore rules above.
2. Upload this folder to the existing GitHub Pages repository, replacing the previous files.
3. Open the website on desktop and mobile, then hard-refresh.
4. Sign in to Admin and add/update a test product. The product text should appear on both devices once Firestore save succeeds.
5. For a cross-device photo test, enter an HTTPS image URL in the hosted image URL field.

## Still not production-ready
- Orders, cart, wishlist and reviews remain browser-local.
- Customer review submission/verified-purchase flow is not connected.
- Product image hosting is not configured yet.
- Razorpay live payment backend, signature verification and webhooks are not implemented.
- Do not accept live payments until the payment backend is implemented and tested.
