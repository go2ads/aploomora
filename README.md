# AP Loomora – Firebase + Cloudinary Product Images

## Included
- Firebase Authentication for the authorised admin account.
- Firestore product sync for public storefront reads and admin product writes.
- Cloudinary direct unsigned image upload from the Admin product form.
- Product image HTTPS URL saved into Firestore, so mobile and desktop can load the same image.
- Existing 4:5 product image styling is retained.

## Cloudinary settings used
- Cloud name: `vtyxmi6o`
- Upload preset: `aploomora_products`
- Upload mode: unsigned
- Upload folder: `aploomora/products`

These values are configured in `app.js` in:
`CLOUDINARY_CLOUD_NAME` and `CLOUDINARY_UPLOAD_PRESET`.

## Important Cloudinary security
Unsigned upload presets are public browser-side settings. In Cloudinary Settings → Upload → Upload presets, keep this preset restricted:
- Allowed formats: jpg, jpeg, png, webp
- Maximum file size: 10 MB (the website also checks this)
- Use a dedicated folder: `aploomora/products`
Do not put your Cloudinary API Secret in website code or share it.

## Deploy and test
1. Replace the files in your GitHub Pages repository with the contents of this folder.
2. Wait for GitHub Pages deployment, then hard-refresh the site on mobile and desktop.
3. Sign in to Admin using the Firebase admin account.
4. Add or edit a product, choose a photo, then press Save product.
5. Wait for the “Product and image saved” confirmation.
6. Open the storefront on another device. The image should load from the Cloudinary HTTPS URL saved in Firestore.

## Firestore Rules
The product collection needs public read and authenticated admin write. Use the rules already set in your Firebase console; do not enable public writes or test mode.

## Notes
- Existing products that were saved before Cloudinary integration may have no hosted image URL. Edit each such product, choose its photo again, and save it to upload the image.
- Product image uploads require internet access and a valid Cloudinary unsigned preset.
- Orders, cart, customer review submission, and Razorpay live payment are not included in this update.

## Multiple product image gallery
- Admin can select up to 5 product photos at once.
- The first selected photo is the main product-list image; all selected URLs are saved in Firestore as `images`.
- Product details page uses the saved gallery for thumbnails and image switching.
- When editing a product without selecting new files, its existing gallery is preserved. Selecting new files replaces the existing gallery.
- Each image must be an image file no larger than 10 MB.

## COD order flow (test deployment)
- Checkout validates the required delivery address and phone/PIN formats in the browser.
- COD orders are written to Firestore `orders` and shown in the authorised Admin dashboard via a live listener.
- Admin can update the order status; status updates are written to Firestore.
- Online payment remains disabled until Razorpay is integrated with a trusted server-side order creation and signature verification flow.

### Firestore rules addition for COD orders
Keep the existing `products` rules and add this `orders` match inside the same `match /databases/{database}/documents` block. It permits guest COD order creation but keeps customer addresses and order details readable only by the authorised admin. This is a starter rule set for controlled testing, not full production anti-spam/fraud protection; before public launch, move order creation and price/stock validation to a trusted backend (Cloud Functions or your own server), and add rate limiting / abuse controls.

```javascript
match /orders/{orderId} {
  allow create: if request.resource.data.keys().hasOnly([
      'items', 'address', 'total', 'method', 'status', 'created', 'createdAt'
    ])
    && request.resource.data.method == 'Cash on Delivery'
    && request.resource.data.status == 'Order placed'
    && request.resource.data.total is number
    && request.resource.data.total > 0
    && request.resource.data.items is list
    && request.resource.data.items.size() > 0
    && request.resource.data.address is map
    && request.resource.data.address.keys().hasOnly([
      'name', 'phone', 'email', 'address', 'city', 'state', 'pin'
    ]);
  allow read, update, delete: if request.auth != null
    && request.auth.token.email == 'aploomora@gmail.com';
}
```

Do not replace the whole Rules page with only this block. Merge it with the existing `products` match. Test with one low-value COD order first. Customer personal details must not be made publicly readable.

### Customer order tracking (new)
The storefront now includes a **Track Order** page. It reads only a separate `orderTracking/{orderId}` document. This public tracking document contains the order status, total and item count only; it does not contain the customer's name, phone number, email or delivery address. The full `orders/{orderId}` document remains admin-only.

Add this match inside the same `match /databases/{database}/documents` block, alongside `products` and `orders`:

```javascript
match /orderTracking/{orderId} {
  allow get: if true;
  allow list: if false;
  allow create: if request.resource.data.keys().hasOnly([
      'status', 'total', 'itemCount', 'createdAt', 'updatedAt'
    ])
    && request.resource.data.status == 'Order Placed'
    && request.resource.data.total is number
    && request.resource.data.itemCount is int;
  allow update: if request.auth != null
    && request.auth.token.email == 'aploomora@gmail.com'
    && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'updatedAt'])
    && request.resource.data.status in [
      'Order Placed', 'Order Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered'
    ];
  allow delete: if request.auth != null
    && request.auth.token.email == 'aploomora@gmail.com';
}
```

The app writes the private order first and then its public tracking summary. If the tracking summary write is denied, the checkout may show an error even though the private order was already created; check Firestore before retrying to avoid duplicate orders. This client-side guest order flow is still a starter implementation: before public launch, move order creation and tracking-summary creation to a trusted backend and add anti-abuse/rate-limit controls.


## Customer accounts and My Orders (new update)
- Customers can create an account with email/password (password minimum 6 characters) or sign in.
- Checkout requires a signed-in customer for new orders.
- New orders include `customerUid` and `customerEmail`.
- My Orders lists only orders whose `customerUid` matches the signed-in Firebase user.
- Selecting an order shows item images, names, quantities, prices, delivery address, total and status timeline.
- Admin dashboard now has a status dropdown for each order; status updates are synced to both `orders` and `orderTracking`.

### Required Firestore Rules update
Before deploying this version, replace the current Firestore Rules with the complete contents of `FIRESTORE_RULES_CUSTOMER_ORDERS.txt`. This allows each signed-in customer to read only their own order documents and keeps admin access. Existing guest orders created before this update have no `customerUid` and will remain visible to admin only; they cannot automatically appear in a customer's My Orders.

### Deployment
1. Replace the website files in your GitHub repository with the files in this folder.
2. In Firebase Console → Authentication → Sign-in method, enable **Email/Password**.
3. In Firestore → Rules, replace the current rules with `FIRESTORE_RULES_CUSTOMER_ORDERS.txt`, then Publish.
4. Deploy the updated site.
5. Test by creating a customer account, placing a test COD order while signed in, then open My Orders.
6. Sign in as admin in the admin page and change the order status from the dropdown.

Note: The client-side order creation is suitable for controlled testing only. For public production use, move order creation and validation to a trusted backend to prevent forged order totals and abusive submissions. Do not publish the rules until you are ready to deploy this matching code.


## Refreshed storefront navigation (December 2026)
- Ivory home header with AP Loomora brand artwork; the brand row collapses when the visitor scrolls down.
- Search and occasion category navigation remain available on customer pages.
- Mobile bottom navigation: Home, Wishlist, Cart, Account. Category and product detail pages retain the bottom navigation; search-result views hide it.
- Account hub links to My Orders, Shop Hampers, Track Order, contact, policies and Admin.
- Typography uses Inter throughout; logo pink is limited to the supplied brand artwork.
- `assets/ap-loomora-logo.png` is the header brand artwork.
