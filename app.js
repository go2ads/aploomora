const defaultProducts=[
{id:1,name:"Wine Soft Silk Saree Gift Hamper",category:"Saree Hampers",price:2199,old:2599,tag:"Bestseller",image:"",desc:"A beautiful wine soft silk saree hamper with thoughtfully matched accessories, neatly arranged in a premium gift box."},
{id:2,name:"Royal Blue Premium Gift Hamper",category:"Saree Hampers",price:2299,old:2799,tag:"Popular",image:"",desc:"A royal blue saree presented in an elegant gift box, curated for a memorable celebration."},
{id:3,name:"Anniversary Love Gift Hamper",category:"Anniversary",price:2499,old:2999,tag:"Made with love",image:"",desc:"A romantic keepsake hamper for a special anniversary, finished with thoughtful details."},
{id:4,name:"Birthday Surprise Gift Hamper",category:"Birthday",price:1899,old:2299,tag:"Gift favourite",image:"",desc:"A delightful birthday gift hamper, beautifully packed and ready to surprise someone special."},
{id:5,name:"Wedding Special Saree Hamper",category:"Wedding",price:2999,old:3499,tag:"Wedding edit",image:"",desc:"A celebration-ready saree hamper for weddings and family occasions."},
{id:6,name:"Ivory Luxury Gift Hamper",category:"Custom Hampers",price:2699,old:3199,tag:"Premium",image:"",desc:"An elegant ivory gift box with a premium personalised touch."},
{id:7,name:"Bottle Green Saree Gift Hamper",category:"Saree Hampers",price:2199,old:2599,tag:"New arrival",image:"",desc:"A classic bottle green saree gift hamper, thoughtfully curated."},
{id:8,name:"Personalised Celebration Hamper",category:"Custom Hampers",price:1999,old:2499,tag:"Customisable",image:"",desc:"A thoughtful hamper curated for your chosen occasion."}
];
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let savedAddresses=[],selectedAddressId="",detailQuantity=1;
let products=read("apl_products",defaultProducts),cart=read("apl_cart",[]),wishlist=read("apl_wishlist",[]),orders=read("apl_orders",[]),activeCategory="All",selectedProduct=null,buyNowMode=false,checkoutAddress=null,filteredMin="",filteredMax="";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],money=n=>"₹"+Number(n).toLocaleString("en-IN");
function toast(s){let t=$("#toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2100)}
function saveAll(){write("apl_products",products);write("apl_cart",cart);write("apl_wishlist",wishlist);write("apl_orders",orders);updateCounts();saveCustomerShoppingState()}
function saveCustomerShoppingState(){
 const user=window.aplFirebase?.auth?.currentUser;
 if(!user||!window.aplFirebase?.saveShoppingState)return;
 window.aplFirebase.saveShoppingState({cart,wishlist,abandonedCheckout:abandonedCheckoutItems()})
  .catch(err=>console.warn("Customer shopping sync failed",err));
}
async function loadCustomerShoppingState(user){
 if(!user||!window.aplFirebase?.loadShoppingState)return;
 try{
  const state=await window.aplFirebase.loadShoppingState();
  if(!state)return;
  cart=Array.isArray(state.cart)?state.cart:[];
  wishlist=Array.isArray(state.wishlist)?state.wishlist:[];
  write("apl_cart",cart);write("apl_wishlist",wishlist);
  write("apl_abandoned_checkout",Array.isArray(state.abandonedCheckout)?state.abandonedCheckout:[]);
  updateCounts();renderHome();
  if(!$("#cartPage").classList.contains("hidden"))renderCart();
  if(!$("#wishlistPage").classList.contains("hidden"))renderWishlist();
 }catch(err){console.warn("Customer shopping state could not be loaded",err)}
}
function updateCounts(){const c=cart.reduce((n,x)=>n+x.qty,0);$("#cartCount").textContent=c;$("#wishCount").textContent=wishlist.length;$("#bottomWishCount").textContent=wishlist.length;$("#bottomCartCount").textContent=c;$("#bottomWishCount").classList.toggle("zero-count",!wishlist.length);$("#bottomCartCount").classList.toggle("zero-count",!c);$("#cartPageCount").textContent=`(${c} items)`}
function productCard(p){let discount=p.old>p.price?Math.round((1-p.price/p.old)*100):0;let bought=Math.max(0,Number(p.boughtCount??20)||0);let inStock=Number(p.stockQuantity||0)>=1;return `<article class="product-card" data-product="${p.id}" role="button" tabindex="0"><div class="product-image">${p.image?`<img src="${esc(p.image)}" alt="${esc(p.name)}">`:`<div class="product-placeholder">AP Loomora</div>`}<button class="wish-btn" data-wish="${p.id}">${wishlist.includes(p.id)?"♥":"♡"}</button></div><div class="product-info"><span class="stock-status ${inStock?'in-stock':'out-of-stock'}">${inStock?'In stock':'Out of stock'}</span><h3 data-product="${p.id}">${esc(p.name)}</h3><div class="product-price-line"><span class="price">${money(p.price)}</span><span class="mrp">${p.old?money(p.old):""}</span><span class="discount">${discount?discount+"% off":""}</span></div><p class="bought-count"><strong>${bought}+ bought</strong> <span>in past month</span></p></div></article>`}
function boughtRankedProducts(){
 return [...products].sort((a,b)=>(Number(b.boughtCount)||0)-(Number(a.boughtCount)||0));
}
function homeCarouselCard(p){
 return productCard(p).replace('class="product-card"','class="product-card home-product-card"');
}
function abandonedCheckoutItems(){return read("apl_abandoned_checkout",[]).filter(x=>x&&x.id!=null);}
function rememberCheckoutItems(items){
 const previous=abandonedCheckoutItems(),now=Date.now(),next=[...previous];
 for(const item of items){const id=String(item.id);const old=next.find(x=>String(x.id)===id);if(old){old.updatedAt=now;old.qty=Number(item.qty)||1;}else next.push({id,qty:Number(item.qty)||1,updatedAt:now});}
 write("apl_abandoned_checkout",next.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,40));saveCustomerShoppingState();
}
function removePurchasedCheckoutItems(items){
 const purchased=new Set(items.map(x=>String(x.id)));
 write("apl_abandoned_checkout",abandonedCheckoutItems().filter(x=>!purchased.has(String(x.id))));saveCustomerShoppingState();
}
function renderHome(){
 const user=window.aplFirebase?.auth?.currentUser;
 const abandoned=abandonedCheckoutItems().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
 const priorityIds=[...abandoned.map(x=>x.id),...cart.map(x=>x.id),...wishlist];
 const seen=new Set();
 const personal=priorityIds.map(String).filter(id=>{if(seen.has(id))return false;seen.add(id);return true;}).map(id=>products.find(p=>String(p.id)===id)).filter(Boolean);
 const personalSection=$("#personalCarousel")?.closest(".home-section");
 if(personalSection)personalSection.classList.toggle("hidden",!user||personal.length===0);
 const ranked=boughtRankedProducts();
 const rows=[
  {id:"personalCarousel",items:personal,empty:"Your checkout, cart and wishlist products will appear here."},
  {id:"birthdayCarousel",items:ranked.filter(p=>categoryKey(p.category)==="birthday").slice(0,12),empty:"Birthday hampers will appear here soon."},
  {id:"anniversaryCarousel",items:ranked.filter(p=>categoryKey(p.category)==="anniversary").slice(0,12),empty:"Anniversary hampers will appear here soon."},
  {id:"weddingCarousel",items:ranked.filter(p=>categoryKey(p.category)==="wedding").slice(0,12),empty:"Wedding hampers will appear here soon."},
  {id:"customCarousel",items:ranked.filter(p=>categoryKey(p.category)==="custom").slice(0,12),empty:"Custom hampers will appear here soon."}
 ];
 rows.forEach(row=>{const el=$("#"+row.id);if(el)el.innerHTML=row.items.length?row.items.map(homeCarouselCard).join(""):`<div class="empty">${row.empty}</div>`;});
 updateCounts();
}
function categoryKey(value){
 const v=String(value||"").trim().toLowerCase();
 if(v==="custom"||v==="custom hampers")return "custom";
 return v;
}
function renderListing(){let list=products.filter(p=>(activeCategory==="All"||categoryKey(p.category)===categoryKey(activeCategory))&&(!filteredMin||p.price>=+filteredMin)&&(!filteredMax||p.price<=+filteredMax));let q=$("#searchInput").value.trim().toLowerCase();if(q)list=list.filter(p=>(p.name+" "+p.category+" "+p.desc).toLowerCase().includes(q));let sort=$("#sortSelect").value;if(sort==="low")list.sort((a,b)=>a.price-b.price);if(sort==="high")list.sort((a,b)=>b.price-a.price);$("#listingGrid").innerHTML=list.map(productCard).join("")||'<div class="empty">No hampers found. Try changing your search.</div>';document.body.classList.toggle("search-results-view",!!q)}
function productReviews(p){return Array.isArray(p.reviews)?p.reviews:[]}
function reviewSummary(p){let r=productReviews(p);if(!r.length)return '☆ No ratings yet · Be the first to review';let avg=r.reduce((n,x)=>n+(+x.rating||0),0)/r.length;return `★ ${avg.toFixed(1)} · ${r.length} customer review${r.length===1?'':'s'}`}
function renderReviews(p){let reviews=productReviews(p),counts=[5,4,3,2,1].map(n=>({n,count:reviews.filter(r=>+r.rating===n).length})),avg=reviews.length?reviews.reduce((n,x)=>n+(+x.rating||0),0)/reviews.length:0;let el=$('#reviewsSection');el.innerHTML=`<div class="reviews-head"><div><small>REAL CUSTOMER FEEDBACK</small><h2>Customer Ratings & Reviews</h2><p>${esc(p.name)}</p></div><button class="outline-btn" id="closeReviews">Close</button></div>${reviews.length?`<div class="review-summary"><div class="review-average"><strong>${avg.toFixed(1)}</strong><span>★★★★★</span><small>${reviews.length} review${reviews.length===1?'':'s'}</small></div><div class="rating-bars">${counts.map(x=>`<div><span>${x.n} ★</span><div class="rating-track"><i style="width:${x.count/reviews.length*100}%"></i></div><small>${x.count}</small></div>`).join('')}</div></div><div class="review-list">${reviews.map(r=>`<article class="review-item"><div class="review-customer"><b>${esc(r.name||'Customer')}</b><span>${'★'.repeat(Math.max(0,Math.min(5,+r.rating||0)))}${'☆'.repeat(5-Math.max(0,Math.min(5,+r.rating||0)))}</span></div><small>${esc(r.date||'')}</small><p>${esc(r.text||'')}</p>${r.verified?'<em>✓ Verified Purchase</em>':''}</article>`).join('')}</div>`:`<div class="no-reviews"><div>☆</div><h3>No reviews yet</h3><p>Be the first customer to share your experience with this gift hamper.</p></div>`}`;el.classList.remove('hidden');el.scrollIntoView({behavior:'smooth',block:'start'})}
function workingDayDeliveryDate(days){
 const d=new Date();let count=0;
 while(count<days){d.setDate(d.getDate()+1);if(d.getDay()!==0)count++;}
 return d.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"});
}
function deliveryDaysForAddress(a){
 if(!a)return null;
 const country=String(a.country||"India").trim().toLowerCase();
 if(country==="india"||country==="in"){
   const state=String(a.state||"").trim().toLowerCase().replace(/\s+/g," "),pin=String(a.pin||"").replace(/\D/g,"");return state==="tamil nadu"||(!state&&/^6[0-4]/.test(pin))?8:10;
 }
 return 15;
}
function updateProductDeliveryEstimate(){
 const el=$("#productDeliveryEstimate");if(!el)return;
 const address=selectedCheckoutAddress||savedAddresses.find(a=>a.id===selectedAddressId)||savedAddresses[0];
 const days=deliveryDaysForAddress(address);
 el.innerHTML=days?`<span class="delivery-estimate-label">FREE delivery</span> <strong>${workingDayDeliveryDate(days)}</strong><small>Estimated delivery based on your saved address</small>`:`<span class="delivery-estimate-label">Estimated delivery</span><small>Add a delivery address at checkout to see your estimated date.</small>`;
}
let selectedCheckoutAddress=null;
function renderProduct(id){
 const p=products.find(x=>String(x.id)===String(id));if(!p)return;
 selectedProduct=p.id;detailQuantity=1;
 const disc=p.old>p.price?Math.round((1-p.price/p.old)*100):0;
 const bought=Math.max(0,Number(p.boughtCount??20)||0);
 const stock=Math.max(0,Number(p.stockQuantity)||0),inStock=stock>=1;
 const gallery=[...(Array.isArray(p.images)?p.images:[]),p.image].filter((v,i,a)=>v&&a.indexOf(v)===i);
 const main=gallery[0]||"";
 let related=products.filter(x=>x.id!==p.id&&x.category===p.category).slice(0,5);
 if(related.length<4)related=related.concat(products.filter(x=>x.id!==p.id&&!related.some(r=>r.id===x.id)).slice(0,5-related.length));
 $("#productDetail").innerHTML=`<div class="detail-gallery-wrap"><div class="detail-gallery"><div class="thumbs">${gallery.map((src,i)=>`<button class="thumb ${i===0?'active':''}" data-gallery="${i}"><img src="${esc(src)}" alt="${esc(p.name)} view ${i+1}"></button>`).join("")}</div><button class="main-photo" id="openProductImage" data-zoom="${esc(main)}" aria-label="Zoom product image">${main?`<img id="detailMainImage" src="${esc(main)}" alt="${esc(p.name)}">`:`<div class="product-placeholder">AP Loomora</div>`}<span class="zoom-hint">⌕ Tap to zoom</span></button></div></div><div class="detail-info"><span class="stock-status ${inStock?'in-stock':'out-of-stock'}">${inStock?'In stock':'Out of stock'}</span><h1>${esc(p.name)}</h1><p class="bought-count detail-bought-count"><strong>${bought}+ bought</strong> <span>in past month</span></p><div class="big-price">${money(p.price)} ${p.old?`<span class="mrp">${money(p.old)}</span>`:""} ${disc?`<span class="discount">${disc}% off</span>`:""}</div><h3 class="detail-description-title">About this hamper</h3><p>${esc(p.desc||"A thoughtfully curated gift hamper from AP Loomora, beautifully packed for your special moments.")}</p>${String(p.category||"").trim().toLowerCase()==="custom"?`<p class="customisation-note"><strong>Note:</strong> For customisation kindly contact on WhatsApp <a href="https://wa.me/917708326877" target="_blank" rel="noopener">+91 7708326877</a> with your order ID.</p>`:""}<div id="productDeliveryEstimate" class="product-delivery-estimate"></div><div class="detail-quantity"><label for="detailQty">Quantity</label><div class="qty-control"><button type="button" id="detailQtyMinus" ${!inStock?'disabled':''}>−</button><span id="detailQty">1</span><button type="button" id="detailQtyPlus" ${!inStock?'disabled':''}>+</button></div></div><div class="product-sticky-actions" id="productStickyActions"><button class="yellow-btn" id="detailAddBtn" ${!inStock?'disabled':''}>Add to Cart</button><button class="orange-btn" id="detailBuyBtn" ${!inStock?'disabled':''}>Buy Now</button></div><div class="highlights"><h3>Product highlights</h3><div class="highlight-grid"><div><small>Category</small>${esc(p.category)}</div><div><small>Brand</small>AP Loomora</div><div><small>Packaging</small>Premium gift box</div><div><small>Availability</small>${inStock?'In stock':'Out of stock'}</div></div></div><div class="highlights"><h3>Delivery & care</h3><p>Each hamper is carefully arranged and packed with attention to detail.</p></div></div>`;
 $("#relatedGrid").innerHTML=related.map(productCard).join("");
 updateProductDeliveryEstimate();
}

function renderMyOrders(list){
 const el=$("#myOrdersList");
 if(!list.length){el.innerHTML='<div class="empty">No orders found in this account yet.</div>';return;}
 el.innerHTML=list.map(o=>`<button class="my-order-row" data-myorder="${esc(o.id)}"><span class="my-order-thumb">${o.items?.[0]?.image?`<img src="${esc(o.items[0].image)}">`:"🎁"}</span><span class="my-order-main"><b>Order #${esc(o.id)}</b><small>${esc(o.items?.map(x=>x.name).join(", ")||"Gift hamper")}</small><small>${esc(o.status||"Order Placed")} · ${money(o.total)}</small></span><span>View details ›</span></button>`).join("");
}
async function openMyOrder(id){
 const out=$("#myOrderDetail");out.classList.remove("hidden");out.innerHTML='<p>Loading order details…</p>';
 try{
  const o=await window.aplFirebase.getCustomerOrder(id);
  if(!o){out.innerHTML='<p>Order not found in your account.</p>';return;}
  const steps=["Order Placed","Order Confirmed","Processing","Packed","Shipped","Delivered"],status=o.status==="Order placed"?"Order Placed":o.status,current=steps.indexOf(status);
  out.innerHTML=`<button class="link-btn" id="backMyOrders">← Back to My Orders</button><h2>Order details</h2><p><b>Order ID:</b> ${esc(o.id)}</p><p><b>Order date:</b> ${esc(o.created||"")}</p><p><b>Total:</b> ${money(o.total)}</p><h3>Products</h3>${(o.items||[]).map(x=>`<div class="my-order-product">${x.image?`<img src="${esc(x.image)}">`:"🎁"}<span><b>${esc(x.name)}</b><small>Qty: ${x.quantity} · ${money(x.price)} each</small></span></div>`).join("")}<h3>Delivery address</h3><p>${esc(o.address?.name||"")} · ${esc(o.address?.phone||"")}<br>${esc(o.address?.address||"")}, ${esc(o.address?.city||"")} – ${esc(o.address?.pin||"")}</p><h3>Order status: ${esc(status)}</h3><ol class="tracking-steps">${steps.map((s,i)=>`<li class="${i<=current?'done':''} ${i===current?'current':''}"><i>${i<current?'✓':i+1}</i><span>${s}</span></li>`).join("")}</ol>`;
 }catch(err){out.innerHTML='<p>Unable to load this order. Please try again.</p>';console.error(err)}
}
function updateCategoryNavigation(){
 const nav=$("#categoryNav"),links=$$(".category-links a"),indicator=$(".category-active-indicator");if(!nav||!indicator)return;
 let key=activeCategory==="All"?"home":activeCategory.toLowerCase();
 const active=links.find(a=>(a.dataset.category||"home").toLowerCase()===key) || (key==="saree hampers"?links[0]:null);
 links.forEach(a=>a.classList.toggle("active",a===active));
 if(active){const navRect=nav.getBoundingClientRect(),r=active.getBoundingClientRect();indicator.style.width=r.width+"px";indicator.style.transform=`translateX(${r.left-navRect.left+nav.scrollLeft}px)`;indicator.style.opacity="1";}else indicator.style.opacity="0";
}
function updateBottomNavigation(){
 const nav=$("#bottomNav"),indicator=$(".bottom-active-indicator"),active=nav?.querySelector("button.active");
 if(!nav||!indicator||!active)return;
 const label=active.querySelector("small");
 const left=active.offsetLeft+(active.offsetWidth-24)/2;
 const bottom=label ? Math.max(3,nav.clientHeight-(label.offsetTop+label.offsetHeight)-2) : 5;
 indicator.style.bottom=bottom+"px";
 indicator.style.transform=`translateX(${left}px)`;
 indicator.style.opacity="1";
}
function persistCurrentPage(page){
 const params=new URLSearchParams();params.set("page",page);
 if(page==="product"&&selectedProduct!=null)params.set("id",String(selectedProduct));
 if(page==="listing"){params.set("category",activeCategory);const q=$("#searchInput")?.value?.trim();if(q)params.set("q",q);}
 if(page==="checkout"&&buyNowMode)params.set("mode","buy");
 const next="#"+params.toString();if(location.hash!==next)history.replaceState({page},"",next);
}
function restoreCurrentPage(){
 const raw=location.hash.replace(/^#/,"");if(!raw)return "home";
 const params=new URLSearchParams(raw);const page=params.get("page");
 const allowed=["home","listing","product","cart","wishlist","account","login","checkout","confirmation","tracking","myorders","addresses","admin"];
 if(!allowed.includes(page))return "home";
 if(page==="listing"){activeCategory=params.get("category")||"All";if($("#searchInput"))$("#searchInput").value=params.get("q")||"";}
 if(page==="product"){const id=params.get("id");if(id!=null){selectedProduct=id;renderProduct(id);}}
 if(page==="checkout")buyNowMode=params.get("mode")==="buy";
 return page;
}
function showPage(page,restoring=false){
 if(!restoring)persistCurrentPage(page);
 $$(".page").forEach(x=>x.classList.add("hidden"));let el=$("#"+page+"Page");if(el)el.classList.remove("hidden");
 const isSearch=page==="listing" && !!$("#searchInput").value.trim();document.body.classList.toggle("search-results-view",isSearch);
 document.body.classList.toggle("home-view",page==="home");if(page==="home")document.body.classList.remove("brand-scrolled");
 $$("#bottomNav button").forEach(x=>x.classList.remove("active"));
 let activeBottom=page==="wishlist"?"bottomWishlist":page==="cart"?"bottomCart":(["account","myorders","addresses","login"].includes(page)?"bottomAccount": "");if(["home","listing","product","checkout","confirmation","tracking"].includes(page))$("#bottomNav [data-page=home]")?.classList.add("active");if(activeBottom)$("#"+activeBottom)?.classList.add("active");updateCategoryNavigation();updateBottomNavigation();
 if(page==="wishlist")renderWishlist();if(page==="product")updateProductDeliveryEstimate();if(page==="listing")renderListing();if(page==="cart")renderCart();if(page==="checkout")renderCheckout();if(page==="home")renderHome();if(page==="admin")renderAdmin();if(page==="myorders")loadMyOrders();if(page==="addresses")loadSavedAddressesPage();
 const user=window.aplFirebase?.auth?.currentUser;
 window.scrollTo({top:0,behavior:"instant"});
}
function addCart(id,qty=1){const p=products.find(x=>String(x.id)===String(id));if(!p)return;const stock=Math.max(0,Number(p.stockQuantity)||0);if(stock<1){toast("This product is out of stock");return}let x=cart.find(a=>String(a.id)===String(id));const next=(x?.qty||0)+qty;if(next>stock){toast("Only "+stock+" item(s) available");return}if(x)x.qty=next;else cart.push({id,qty});saveAll();toast("Added to cart")}
function renderWishlist(){const el=$("#wishlistGrid");const saved=products.filter(p=>wishlist.includes(p.id));el.innerHTML=saved.length?saved.map(productCard).join(''):'<div class="empty">Your wishlist is empty. Tap the heart on a hamper to save it.</div>';updateCounts()}
function renderCart(){let total=0;$("#cartItems").innerHTML=cart.length?cart.map(x=>{let p=products.find(y=>y.id===x.id);if(!p)return"";total+=p.price*x.qty;return `<div class="cart-row"><div class="cart-photo">${p.image?`<img src="${esc(p.image)}">`:"🎁"}</div><div><h3>${esc(p.name)}</h3><span class="price">${money(p.price)}</span><div class="qty-control"><button data-qty="${p.id}" data-delta="-1">−</button>${x.qty}<button data-qty="${p.id}" data-delta="1">+</button></div><div class="cart-row-actions"><button data-remove="${p.id}">Remove</button><button data-wish="${p.id}">♡ Wishlist</button><button data-buy="${p.id}">Buy Now</button></div></div><strong>${money(p.price*x.qty)}</strong></div>`}).join(""):'<div class="empty">Your cart is empty. Find a lovely hamper to get started.</div>';let shipping=total?0:0;$("#cartSummary").innerHTML=`<h3>Price details</h3><div class="summary-line"><span>Item total</span><b>${money(total)}</b></div><div class="summary-line"><span>Delivery</span><b>${shipping?"₹"+shipping:"FREE"}</b></div><div class="summary-line total"><span>Total amount</span><span>${money(total+shipping)}</span></div><button class="yellow-btn full-width" id="cartCheckout" ${!cart.length?"disabled":""}>Proceed to checkout</button><p class="secure-note">Delivery charges, if any, will be shown before order placement.</p>`;updateCounts()}
function cartTotal(){return cart.reduce((n,x)=>{let p=products.find(y=>y.id===x.id);return n+(p?p.price*x.qty:0)},0)}
function beginCheckout(mode=false){buyNowMode=mode;selectedAddressId="";selectedCheckoutAddress=null;const checkoutItems=mode?[{id:selectedProduct,qty:detailQuantity}]:cart.map(x=>({...x}));rememberCheckoutItems(checkoutItems);showPage("checkout");renderCheckout()}
async function fillStateFromPostalCode(form){
 try{
  const country=form?.elements?.country?.value||"India",pin=form?.elements?.pin?.value?.trim()||"";
  if(country!=="India"||!/^\\d{6}$/.test(pin))return;
  const response=await fetch("https://api.postalpincode.in/pincode/"+encodeURIComponent(pin));
  const data=await response.json(),office=data?.[0]?.PostOffice?.[0];
  if(office?.State&&form.elements.state){form.elements.state.value=office.State;}
 }catch(err){/* Keep manual state entry available if the postal lookup is unavailable. */}
}
document.addEventListener("change",e=>{if(e.target?.name==="pin")fillStateFromPostalCode(e.target.form);});
function addressSummary(a){
 return `<div class="checkout-selected-address"><b>${esc(a.label||"Address")}</b><p>${esc(a.name||"")} · ${esc(a.phone||"")}<br>${esc(a.address||"")}, ${esc(a.city||"")}, ${esc(a.state||"")} ${esc(a.pin||"")}<br>${esc(a.country||"India")}</p><button type="button" class="link-btn" id="changeAddressBtn">Change</button></div>`;
}
function renderAddressChoices(){
 const box=$("#checkoutSavedAddress");if(!box)return;
 const choices=savedAddresses.map(a=>`<div class="address-choice"><div>${addressSummary(a).replace('id="changeAddressBtn"','')}</div><button type="button" class="yellow-btn" data-select-address="${esc(a.id)}">Deliver here</button></div>`).join("");
 box.innerHTML=`<div class="address-choice-panel"><h4>Choose delivery address</h4>${choices}<button type="button" class="outline-btn" id="addNewCheckoutAddress">+ Add new address</button></div>`;
}
function updatePaymentAvailability(){
 const country=String(selectedCheckoutAddress?.country||"India").trim().toLowerCase();
 const international=!(country==="india"||country==="in");
 const codLabel=$('input[name="payment"][value="cod"]')?.closest("label");
 if(codLabel)codLabel.classList.toggle("hidden",international);
 const onlineRadio=$('input[name="payment"][value="online"]');
 const codRadio=$('input[name="payment"][value="cod"]');
 if(international&&codRadio?.checked&&onlineRadio)onlineRadio.checked=true;
 const note=$(".payment-options")?.nextElementSibling;
 if(note&&international)note.textContent="Cash on Delivery is not available for international deliveries. Online payment is required.";
 else if(note)note.textContent="🔒 Your payment will be processed securely. Online payment activates after Razorpay setup.";
}
async function renderCheckout(){
 let items=buyNowMode&&selectedProduct?[{id:selectedProduct,qty:detailQuantity}]:cart;
 try{savedAddresses=await window.aplFirebase.loadSavedAddresses();}catch(e){savedAddresses=[];}
 savedAddresses.sort((a,b)=>(Number(b.updatedAtClient)||b.updatedAt?.toMillis?.()||0)-(Number(a.updatedAtClient)||a.updatedAt?.toMillis?.()||0));
 if(!selectedAddressId&&savedAddresses.length)selectedAddressId=savedAddresses[0].id;
 selectedCheckoutAddress=savedAddresses.find(a=>String(a.id)===String(selectedAddressId))||null;
 updatePaymentAvailability();
 const box=$("#checkoutSavedAddress"),form=$("#addressForm");
 if(selectedCheckoutAddress){box.innerHTML=addressSummary(selectedCheckoutAddress);form.classList.add("hidden");}
 else if(savedAddresses.length){renderAddressChoices();form.classList.add("hidden");}
 else{box.innerHTML='<p class="secure-note">No saved delivery address yet.</p><button type="button" class="yellow-btn" id="addNewCheckoutAddress">Add address</button>';form.classList.add("hidden");}
 let total=0;
 $("#checkoutItems").innerHTML=items.map(x=>{let p=products.find(y=>String(y.id)===String(x.id));if(!p)return"";const stock=Math.max(0,Number(p.stockQuantity)||0);const qty=Math.min(x.qty,stock);if(qty!==x.qty)x.qty=qty;total+=p.price*qty;return `<div class="checkout-item"><span>${esc(p.name)}<div class="qty-control"><button type="button" data-checkout-qty="${p.id}" data-delta="-1">−</button>${qty}<button type="button" data-checkout-qty="${p.id}" data-delta="1">+</button></div></span><b>${money(p.price*qty)}</b></div>`}).join("");
 $("#checkoutTotal").innerHTML=`<h3>Price details</h3><div class="summary-line"><span>Product total</span><b>${money(total)}</b></div><div class="summary-line"><span>Delivery</span><b>FREE</b></div><div class="summary-line total"><span>Payable</span><span>${money(total)}</span></div><div class="saving">Free delivery on this order</div>`;
}

async function placeOrder(){
 if(!selectedCheckoutAddress){toast("Please choose or add a delivery address");return;}
 checkoutAddress={...selectedCheckoutAddress};
 let method=$('input[name="payment"]:checked').value;
 const country=String(checkoutAddress.country||"India").trim().toLowerCase();if(method==="cod"&&!(country==="india"||country==="in")){toast("Cash on Delivery is not available outside India.");return;}
 let items=buyNowMode?[{id:selectedProduct,qty:detailQuantity}]:cart;
 if(!items.length){toast("Your cart is empty");return}
 if(method==="online"){toast("Online payment is not active yet. Please contact AP Loomora to arrange payment.");return}
 for(const x of items){const p=products.find(y=>String(y.id)===String(x.id));if(!p||Number(p.stockQuantity||0)<x.qty){toast("Stock is not available for "+(p?.name||"a product"));return;}}const detailedItems=items.map(x=>{let p=products.find(y=>String(y.id)===String(x.id));return {productId:String(x.id),name:p.name,price:Number(p.price),quantity:Number(x.qty),image:p.image||""}});
 const total=detailedItems.reduce((n,x)=>n+x.price*x.quantity,0);
 const order={items:detailedItems,address:checkoutAddress,total,method:"Cash on Delivery",status:"Order placed",created:new Date().toISOString()};
 const btn=$("#placeOrderBtn");btn.disabled=true;btn.textContent="Placing order…";
 try{
   if(!window.aplFirebase?.createOrder) throw new Error("Order service is not ready. Refresh and try again.");
   const orderId=await window.aplFirebase.createOrder(order);
   order.id=orderId;orders.unshift(order);removePurchasedCheckoutItems(items);if(!buyNowMode)cart=[];saveAll();
   $("#confirmationTitle").textContent="Order placed successfully!";
   $("#confirmationText").textContent="Your Cash on Delivery order has been submitted.";
   $("#confirmationDetails").innerHTML=`<b>Order ID: ${esc(orderId)}</b><p>Payment: Cash on Delivery</p><p>Total: ${money(total)}</p><p>Deliver to: ${esc(order.address.name)}, ${esc(order.address.city)} – ${esc(order.address.pin)}</p>`;
   showPage("confirmation");
 }catch(err){console.error(err);toast("Order could not be saved: "+(err.message||"Please try again"));}
 finally{btn.disabled=false;btn.textContent="Continue to payment / Place COD order";}
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderAdmin(){let ok=!!window.aplFirebase?.auth?.currentUser && (window.aplFirebase.auth.currentUser.email||"").toLowerCase()==="aploomora@gmail.com";$("#adminLogin").classList.toggle("hidden",ok);$("#adminPanel").classList.toggle("hidden",!ok);if(!ok)return;$("#adminStats").innerHTML=`<div class="stat">Products<b>${products.length}</b></div><div class="stat">Orders<b>${orders.length}</b></div><div class="stat">COD orders<b>${orders.filter(x=>x.method==="Cash on Delivery").length}</b></div>`;$("#adminProducts").innerHTML=products.map(p=>`<div class="admin-product"><span>${esc(p.name)}<br><b>${money(p.price)}</b><small>Stock: ${Math.max(0,Number(p.stockQuantity)||0)} · ${Number(p.stockQuantity)>=1?"In stock":"Out of stock"}</small></span><span><button data-edit="${p.id}">Edit</button><button data-delete="${p.id}">Delete</button></span></div>`).join("");$("#adminOrders").innerHTML=orders.length?orders.map(o=>`<div class="admin-product"><span><b>${esc(o.id)}</b> · ${esc(o.address?.name||"Customer")}<br>${money(o.total)} · ${esc(o.method)}<br><small>Status: ${esc(o.status||"Order placed")}</small></span><select class="admin-status-select" data-status-select="${esc(o.id)}">${["Order Placed","Order Confirmed","Processing","Packed","Shipped","Delivered"].map(s=>`<option value="${s}" ${((o.status==="Order placed"?"Order Placed":o.status)===s)?"selected":""}>${s}</option>`).join("")}</select></div>`).join(""):"No orders in this browser preview."}
function resetProduct(){let f=$("#productForm");f.reset();f.elements.id.value="";$("#productFormTitle").textContent="Add gift hamper";$("#productImagePreview").innerHTML="<span>Product photo preview</span>";$("#productImageFile").value=""}
function showImagePreview(src){const urls=Array.isArray(src)?src:(src?[src]:[]);$("#productImagePreview").innerHTML=urls.length?urls.map((u,i)=>`<div class="upload-thumb"><img src="${esc(u)}" alt="Product photo ${i+1}"><small>${i===0?'Main image':`Image ${i+1}`}</small></div>`).join(""):'<span>Product photo preview</span>';}
function compressImage(file){return new Promise((resolve,reject)=>{let reader=new FileReader();reader.onerror=reject;reader.onload=()=>{let img=new Image();img.onerror=reject;img.onload=()=>{let scale=Math.min(1,1000/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/jpeg",.76))};img.src=reader.result};reader.readAsDataURL(file)})}
function goCategory(c){activeCategory=categoryKey(c)==="custom"?"Custom":c;showPage("listing");updateCategoryNavigation()}
document.addEventListener("click",e=>{let b=e.target.closest("button,[data-page],[data-product]");if(!b)return;if(b.dataset.page){e.preventDefault();if(b.dataset.page==="home")activeCategory="All";if(b.dataset.category){activeCategory=b.dataset.category;$("#searchInput").value="";}else if(b.dataset.page==="listing")activeCategory="All";showPage(b.dataset.page);return}if(b.dataset.category){goCategory(b.dataset.category);return}if(b.dataset.product){rememberProductView(b.dataset.product);renderProduct(b.dataset.product);showPage("product");return}if(b.dataset.openReviews){let rp=products.find(x=>x.id===+b.dataset.openReviews);if(rp){if(selectedProduct!==rp.id){renderProduct(rp.id);showPage("product")}renderReviews(rp)}return}if(b.id==="closeReviews"){ $("#reviewsSection").classList.add("hidden");return}if(b.dataset.gallery!==undefined){let p=products.find(x=>x.id===selectedProduct);let imgs=[...(Array.isArray(p?.images)?p.images:[]),p?.image].filter((v,i,a)=>v&&a.indexOf(v)===i);let src=imgs[+b.dataset.gallery];if(src){$("#detailMainImage").src=src;$("#openProductImage").dataset.zoom=src;$$(".thumb").forEach((t,i)=>t.classList.toggle("active",i===+b.dataset.gallery))}return}if(b.dataset.zoom){$("#lightboxImage").src=b.dataset.zoom;$("#imageLightbox").classList.remove("hidden");return}if(b.id==="closeLightbox"||b.id==="imageLightbox"){ $("#imageLightbox").classList.add("hidden");return}if(b.dataset.add){addCart(+b.dataset.add);return}if(b.dataset.buy){selectedProduct=+b.dataset.buy;beginCheckout(true);return}if(b.dataset.wish){let id=+b.dataset.wish;wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];saveAll();renderHome();renderListing();toast("Wishlist updated");return}if(b.id==="cartBtn"||b.id==="bottomCart"){showPage("cart");return}if(b.id==="bottomWishlist"||b.id==="wishlistBtn"){showPage("wishlist");return}if(b.id==="accountBtn"||b.id==="desktopAccountBtn"||b.id==="bottomAccount"){showPage("account");return}if(b.dataset.myorder){openMyOrder(b.dataset.myorder);return}if(b.id==="backMyOrders"){showPage("myorders");return}if(b.id==="searchBtn"){activeCategory="All";showPage("listing");return}if(b.id==="cartCheckout"){beginCheckout(false);return}if(b.id==="changeAddressBtn"){renderAddressChoices();return}if(b.id==="addNewCheckoutAddress"){selectedAddressId="";selectedCheckoutAddress=null;$("#addressForm").reset();$("#addressForm").classList.remove("hidden");return}if(b.dataset.selectAddress){selectedAddressId=b.dataset.selectAddress;renderCheckout();updatePaymentAvailability();updateProductDeliveryEstimate();return}if(b.id==="detailQtyMinus"||b.id==="detailQtyPlus"){const currentProduct=products.find(x=>String(x.id)===String(selectedProduct));const maxStock=Math.max(0,Number(currentProduct?.stockQuantity)||0);detailQuantity=Math.max(1,Math.min(maxStock||1,detailQuantity+(b.id==="detailQtyPlus"?1:-1)));$("#detailQty").textContent=detailQuantity;return}
if(b.id==="detailAddBtn"){addCart(selectedProduct,detailQuantity);return}
if(b.id==="detailBuyBtn"){const p=products.find(x=>String(x.id)===String(selectedProduct));if(!p||Number(p.stockQuantity||0)<detailQuantity){toast("Selected quantity is not available");return}selectedCheckoutAddress=null;buyNowMode=true;beginCheckout(true);return}
if(b.dataset.checkoutQty){let items=buyNowMode?[{id:selectedProduct,qty:detailQuantity}]:cart;let x=items.find(y=>y.id===+b.dataset.checkoutQty);if(x){const p=products.find(z=>String(z.id)===String(x.id));x.qty=Math.max(1,Math.min(Number(p?.stockQuantity)||1,x.qty+(+b.dataset.delta)));if(buyNowMode)detailQuantity=x.qty;else{cart=items;saveAll();}}renderCheckout();return}
if(b.dataset.deleteAddress){window.aplFirebase.deleteAddress(b.dataset.deleteAddress).then(refreshCustomerPanel).then(()=>renderCheckout());return}
if(b.dataset.editAddress){const a=savedAddresses.find(x=>x.id===b.dataset.editAddress);if(a){showPage("checkout");selectedAddressId=a.id;renderCheckout().then(()=>{Object.entries(a).forEach(([k,v])=>{if($("#addressForm").elements[k])$("#addressForm").elements[k].value=v;});});}return}
if(b.dataset.qty){let x=cart.find(y=>y.id===+b.dataset.qty);x.qty+=+b.dataset.delta;if(x.qty<=0)cart=cart.filter(y=>y.id!==x.id);saveAll();renderCart();return}if(b.dataset.remove){cart=cart.filter(x=>x.id!==+b.dataset.remove);saveAll();renderCart();return}if(b.id==="placeOrderBtn"){placeOrder();return}if(b.id==="adminExit"){showPage("home");return}if(b.id==="adminLoginBtn"){adminSignIn();return}if(b.id==="resetProductForm"){resetProduct();return}if(b.dataset.edit){let p=products.find(x=>x.id===+b.dataset.edit),f=$("#productForm");Object.entries(p).forEach(([k,v])=>{if(f.elements[k])f.elements[k].value=v});if(f.elements.imageUrl)f.elements.imageUrl.value=(p.image||"").startsWith("http")?p.image:"";showImagePreview((Array.isArray(p.images)&&p.images.length)?p.images:p.image);$("#productImageFile").value="";$("#productFormTitle").textContent="Edit gift hamper";window.scrollTo({top:0,behavior:"smooth"});return}if(b.dataset.delete){if(confirm("Delete this product?")){let id=+b.dataset.delete;products=products.filter(x=>x.id!==id);saveAll();window.aplFirebase?.deleteProduct(id).then(()=>toast("Product deleted from cloud")).catch(err=>toast("Cloud delete failed: "+err.message));renderAdmin()}return}});
$("#searchBtn").onclick=()=>{activeCategory="All";showPage("listing")};$("#searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("#searchBtn").click()});
$("#sortSelect").onchange=renderListing;
$("#addressForm").onsubmit=async e=>{
 e.preventDefault();const address=Object.fromEntries(new FormData(e.target).entries());
 try{selectedAddressId=await window.aplFirebase.saveAddress(address,selectedAddressId||undefined);savedAddresses=await window.aplFirebase.loadSavedAddresses();savedAddresses.sort((a,b)=>(Number(b.updatedAtClient)||b.updatedAt?.toMillis?.()||0)-(Number(a.updatedAtClient)||a.updatedAt?.toMillis?.()||0));selectedCheckoutAddress=savedAddresses.find(a=>a.id===selectedAddressId)||savedAddresses[0]||null;updatePaymentAvailability();e.target.reset();e.target.classList.add("hidden");toast("Address saved to your account.");renderCheckout();updateProductDeliveryEstimate();}
 catch(err){toast("Please sign in to save this address.");showPage("login");}
};
async function loadSavedAddressesPage(){
 const list=$("#savedAddressesPageList");if(!list)return;
 if(!window.aplFirebase?.auth?.currentUser){list.innerHTML='<p>Please sign in to view saved addresses.</p><button class="yellow-btn" data-page="login">Login / Create Account</button>';return;}
 list.innerHTML="<p>Loading saved addresses…</p>";
 try{savedAddresses=await window.aplFirebase.loadSavedAddresses();savedAddresses.sort((a,b)=>(Number(b.updatedAtClient)||b.updatedAt?.toMillis?.()||0)-(Number(a.updatedAtClient)||a.updatedAt?.toMillis?.()||0));list.innerHTML=savedAddresses.length?savedAddresses.map(a=>`<div class="saved-address-row"><b>${esc(a.label||"Address")}</b><p>${esc(a.name||"")}, ${esc(a.phone||"")}<br>${esc(a.address||"")}, ${esc(a.city||"")}, ${esc(a.state||"")} ${esc(a.pin||"")}<br>${esc(a.country||"India")}</p><button class="outline-btn" data-address-edit="${esc(a.id)}">Edit</button><button class="outline-btn" data-address-delete="${esc(a.id)}">Delete</button></div>`).join(""):'<p>No saved addresses yet.</p>';}
 catch(err){list.innerHTML='<p>Could not load addresses: '+esc(err.message)+'</p>';}
}
function fillAddressForm(form,address={}){form.reset();Object.entries(address).forEach(([k,v])=>{if(form.elements[k])form.elements[k].value=v;});form.classList.remove("hidden");}
$("#addAddressPageBtn").onclick=()=>{editingAddressId="";$("#addressManageTitle").textContent="Add new address";fillAddressForm($("#addressManageForm"));};
let editingAddressId="";
$("#cancelAddressEdit").onclick=()=>$("#addressManageForm").classList.add("hidden");
$("#addressManageForm").onsubmit=async e=>{e.preventDefault();try{const address=Object.fromEntries(new FormData(e.target).entries());const id=await window.aplFirebase.saveAddress(address,editingAddressId||undefined);editingAddressId=id;toast("Address saved.");e.target.classList.add("hidden");await loadSavedAddressesPage();}catch(err){toast("Please sign in to save addresses.");}};
async function loadMyOrders(){
 const list=$("#myOrdersList");$("#myOrderDetail").classList.add("hidden");
 if(!window.aplFirebase?.auth?.currentUser){list.innerHTML='<div class="empty">Please <button class="link-btn" data-page="login">login</button> to view your orders.</div>';return;}
 list.innerHTML='<p>Loading your orders…</p>';
 try{const data=await window.aplFirebase.loadCustomerOrders();renderMyOrders(data)}catch(err){list.innerHTML='<p>Could not load orders: '+esc(err.message)+'</p>'}
}
$("#customerAuthForm").onsubmit=async e=>{
 e.preventDefault();const email=$("#customerEmail").value.trim(),password=$("#customerPassword").value;
 try{await window.aplFirebase.loginCustomer(email,password);$("#customerAuthMessage").textContent="Login successful.";refreshCustomerPanel();toast("Welcome back!");showPage("account");}
 catch(err){$("#customerAuthMessage").textContent=err.message}
};
$("#customerRegisterBtn").onclick=async()=>{
 const email=$("#customerEmail").value.trim(),password=$("#customerPassword").value;
 if(!email||password.length<6){$("#customerAuthMessage").textContent="Enter email and password (minimum 6 characters).";return}
 try{await window.aplFirebase.registerCustomer(email,password);$("#customerAuthMessage").textContent="Account created successfully.";refreshCustomerPanel();toast("Account created");showPage("account");}
 catch(err){$("#customerAuthMessage").textContent=err.message}
};
async function refreshCustomerPanel(){
 const u=window.aplFirebase?.auth?.currentUser;
 const yes=!!u&&!((u.email||"").toLowerCase()==="aploomora@gmail.com");
 $("#customerIdentity").textContent=yes?"Hi, "+(u.displayName||u.email.split("@")[0]):"";
 const action=$("#accountBottomAction");if(action){action.textContent=yes?"Logout":"Login / Create Account";action.dataset.action=yes?"logout":"login";}
 if(yes){try{savedAddresses=await window.aplFirebase.loadSavedAddresses();savedAddresses.sort((a,b)=>(Number(b.updatedAtClient)||b.updatedAt?.toMillis?.()||0)-(Number(a.updatedAtClient)||a.updatedAt?.toMillis?.()||0));selectedCheckoutAddress=savedAddresses.find(a=>String(a.id)===String(selectedAddressId))||savedAddresses[0]||null;}catch(e){}}
 updateProductDeliveryEstimate();
}
$("#accountBottomAction").onclick=async()=>{if($("#accountBottomAction").dataset.action==="logout"){await window.aplFirebase.signOut();refreshCustomerPanel();showPage("home");}else showPage("login");};
document.addEventListener("click",async e=>{
 const edit=e.target.closest("[data-address-edit]"),del=e.target.closest("[data-address-delete]");
 if(edit){const a=savedAddresses.find(x=>String(x.id)===String(edit.dataset.addressEdit));if(a){editingAddressId=a.id;$("#addressManageTitle").textContent="Edit saved address";fillAddressForm($("#addressManageForm"),a);$("#addressManageForm").scrollIntoView({behavior:"smooth",block:"center"});}}
 if(del){if(confirm("Delete this saved address?")){await window.aplFirebase.deleteAddress(del.dataset.addressDelete);await loadSavedAddressesPage();}}
});
$("#adminOrders").addEventListener("change",async e=>{
 const sel=e.target.closest("[data-status-select]");if(!sel)return;
 try{await window.aplFirebase.updateOrderStatus(sel.dataset.statusSelect,sel.value);toast("Order status updated");}
 catch(err){toast("Update failed: "+err.message)}
});
const TRACKING_STEPS=["Order Placed","Order Confirmed","Processing","Packed","Shipped","Delivered"];
$("#trackingForm").onsubmit=async e=>{
 e.preventDefault();const id=$("#trackingOrderId").value.trim(),out=$("#trackingResult");
 out.innerHTML='<p class="tracking-loading">Checking your order…</p>';
 try{const data=await window.aplFirebase.getOrderTracking(id);if(!data){out.innerHTML='<p class="tracking-error">Order not found. Please check the Order ID and try again.</p>';return;}
 const current=TRACKING_STEPS.indexOf(data.status);out.innerHTML=`<div class="tracking-summary"><b>Order ID</b><span>${esc(data.id)}</span><b>Order status</b><span>${esc(data.status||"Order Placed")}</span><b>Order total</b><span>${money(Number(data.total)||0)}</span></div><ol class="tracking-steps">${TRACKING_STEPS.map((step,i)=>`<li class="${i<=current?'done':''} ${i===current?'current':''}"><i>${i<current?'✓':i+1}</i><span>${step}</span></li>`).join("")}</ol><p class="tracking-footnote">Status is updated by AP Loomora when your order progresses.</p>`;
 }catch(err){console.error(err);out.innerHTML='<p class="tracking-error">Could not load tracking right now. Please try again later.</p>';}
};
$("#placeOrderBtn").onclick=placeOrder;
const CLOUDINARY_CLOUD_NAME = "vtyxmi6o";
const CLOUDINARY_UPLOAD_PRESET = "aploomora_products";
async function uploadProductImageToCloudinary(file){
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  form.append("folder", "aploomora/products");
  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, { method: "POST", body: form });
  const result = await response.json().catch(()=>({}));
  if (!response.ok || !result.secure_url) throw new Error(result.error?.message || "Cloudinary image upload failed");
  return result.secure_url;
}
$("#productImageFile").addEventListener("change",e=>{
  const files=[...e.target.files];
  if(!files.length)return;
  if(files.length>5){toast("Choose up to 5 product photos");e.target.value="";return}
  const invalid=files.find(file=>!file.type.startsWith("image/")||file.size>10*1024*1024);
  if(invalid){toast(!invalid.type.startsWith("image/")?"Please choose image files only":"Each image must be 10 MB or smaller");e.target.value="";return}
  showImagePreview(files.map(file=>URL.createObjectURL(file)));
});
$("#productForm").onsubmit=async e=>{
  e.preventDefault();
  const f=e.target,fd=new FormData(f),p=Object.fromEntries(fd.entries());
  const submitButton=f.querySelector('button[type="submit"]');
  const imageFiles=[...$("#productImageFile").files];
  p.id=p.id?+p.id:Math.max(0,...products.map(x=>Number(x.id)||0))+1;
  p.price=+p.price;p.old=+p.old||p.price;p.stockQuantity=Math.max(0,parseInt(p.stockQuantity,10)||0);p.boughtCount=Math.max(0,parseInt(p.boughtCount,10)||0);
  const previous=products.find(x=>String(x.id)===String(p.id));
  const hosted=(p.imageUrl||"").trim();
  if(hosted&&!/^https:\/\//i.test(hosted)){toast("Image URL must start with https://");return}
  if(submitButton){submitButton.disabled=true;submitButton.textContent=imageFiles.length?`Uploading ${imageFiles.length} image(s)…`:"Saving…"}
  try{
    if(imageFiles.length){
      toast(`Uploading ${imageFiles.length} product image(s)…`);
      const uploaded=[];
      for(let i=0;i<imageFiles.length;i++){
        if(submitButton)submitButton.textContent=`Uploading image ${i+1}/${imageFiles.length}…`;
        uploaded.push(await uploadProductImageToCloudinary(imageFiles[i]));
      }
      p.images=uploaded;
      p.image=uploaded[0];
    } else if(hosted) {
      p.image=hosted;
      p.images=[hosted];
    } else if(previous) {
      p.images=Array.isArray(previous.images)&&previous.images.length?previous.images:(previous.image?[previous.image]:[]);
      p.image=p.images[0]||previous.image||"";
    } else {
      p.images=[];
      p.image="";
    }
    delete p.imageUrl;
    const i=products.findIndex(x=>String(x.id)===String(p.id));
    if(i>=0)products[i]=p;else products.unshift(p);
    saveAll();
    if(window.aplFirebase) await window.aplFirebase.saveProduct(p);
    toast(`Product saved with ${p.images.length} image(s).`);
    resetProduct();
    renderHome();renderListing();renderAdmin();
  }catch(err){
    toast("Save failed: "+(err.message||"Please try again"));
  }finally{
    if(submitButton){submitButton.disabled=false;submitButton.textContent="Save product"}
  }
};
$("#adminLink")?.addEventListener("click",()=>showPage("admin"));
async function adminSignIn(){let email=$("#adminEmail").value.trim(),password=$("#adminPassword").value;if(!email||!password){toast("Enter admin email and password");return}try{await window.aplFirebase.signIn(email,password);renderAdmin();toast("Admin signed in securely")}catch(err){toast(err.message||"Sign-in failed")}}
function attachFirebaseAuth(){if(!window.aplFirebase||window.aplFirebaseAttached)return;window.aplFirebaseAttached=true;
  // Load public product catalogue for every visitor, not only signed-in admins.
  window.aplFirebase.watchProducts(cloud=>{
    if(cloud.length){
      products=cloud.map(p=>({...p,id:Number(p.id)||p.id}));
      write("apl_products",products);
    }
    renderHome();renderListing();
    if(!$("#adminPage").classList.contains("hidden"))renderAdmin();
  },err=>console.warn("Live product sync unavailable",err));
  window.aplFirebase.onAuthStateChanged(user=>{if(user)loadCustomerShoppingState(user);else{write("apl_abandoned_checkout",[]);}refreshCustomerPanel();renderHome();
    if(user && (user.email||"").toLowerCase()==="aploomora@gmail.com" && !window.aplOrdersWatching){window.aplOrdersWatching=true;window.aplFirebase.watchOrders(cloudOrders=>{orders=cloudOrders;write("apl_orders",orders);renderAdmin();},err=>console.error("Order sync failed",err));}
    if(!$("#adminPage").classList.contains("hidden"))renderAdmin();
  });
}
window.addEventListener("apl-firebase-ready",attachFirebaseAuth);if(window.aplFirebase)attachFirebaseAuth();
let lastScrollY=window.scrollY;window.addEventListener("scroll",()=>{const y=window.scrollY;const down=y>lastScrollY;document.body.classList.remove("brand-scrolled");lastScrollY=y;},{passive:true});
window.addEventListener("resize",updateCategoryNavigation);$("#year").textContent=new Date().getFullYear();saveAll();renderHome();const initialPage=restoreCurrentPage();showPage(initialPage,true);setInterval(()=>{if(!$("#productPage").classList.contains("hidden"))updateProductDeliveryEstimate()},60000);
document.addEventListener("keydown",e=>{if(e.key==="Escape")$("#imageLightbox").classList.add("hidden")});
