const products = [
 {id:1,name:"Wine Soft Silk Saree Gift Hamper",category:"Saree Hampers",price:2199,old:2599,tag:"Bestseller",image:"",desc:"A beautiful wine soft silk saree hamper with thoughtful matching accessories."},
 {id:2,name:"Royal Blue Premium Gift Hamper",category:"Saree Hampers",price:2299,old:2799,tag:"Popular",image:"",desc:"A royal blue saree presented in an elegant gift box."},
 {id:3,name:"Anniversary Love Gift Hamper",category:"Anniversary",price:2499,old:2999,tag:"Made with love",image:"",desc:"A romantic keepsake hamper for a special anniversary."},
 {id:4,name:"Birthday Surprise Gift Hamper",category:"Birthday",price:1899,old:2299,tag:"Gift favourite",image:"",desc:"A delightful birthday gift hamper, beautifully packed."},
 {id:5,name:"Wedding Special Saree Hamper",category:"Wedding",price:2999,old:3499,tag:"Wedding edit",image:"",desc:"A celebration-ready saree hamper for weddings and family occasions."},
 {id:6,name:"Ivory Luxury Gift Hamper",category:"Custom Hampers",price:2699,old:3199,tag:"Premium",image:"",desc:"An elegant ivory gift box with a premium personalised touch."},
 {id:7,name:"Bottle Green Saree Gift Hamper",category:"Saree Hampers",price:2199,old:2599,tag:"New arrival",image:"",desc:"A classic bottle green saree gift hamper, curated with care."},
 {id:8,name:"Personalised Celebration Hamper",category:"Custom Hampers",price:1999,old:2499,tag:"Customisable",image:"",desc:"A thoughtful gift hamper curated for your chosen occasion."}
];
let cart=JSON.parse(localStorage.getItem("apl_cart")||"[]"), wishlist=JSON.parse(localStorage.getItem("apl_wish")||"[]"), activeCat="All", searchTerm="";
const $=s=>document.querySelector(s);
function money(n){return "₹"+n.toLocaleString("en-IN")}
function save(){localStorage.setItem("apl_cart",JSON.stringify(cart));localStorage.setItem("apl_wish",JSON.stringify(wishlist));updateCounts()}
function updateCounts(){$("#cartCount").textContent=cart.reduce((a,x)=>a+x.qty,0);$("#wishCount").textContent=wishlist.length}
function render(){
 let list=products.filter(p=>(activeCat==="All"||p.category===activeCat)&&(`${p.name} ${p.category}`).toLowerCase().includes(searchTerm));
 const sort=$("#sortSelect").value;if(sort==="low")list.sort((a,b)=>a.price-b.price);if(sort==="high")list.sort((a,b)=>b.price-a.price);
 $("#productGrid").innerHTML=list.map(p=>`<article class="product-card"><div class="product-image">${p.image?`<img src="${p.image}" alt="${p.name}">`:`<div class="placeholder">${p.category}<br><small>AP Loomora</small></div>`}<button class="wish" data-wish="${p.id}">${wishlist.includes(p.id)?"♥":"♡"}</button></div><div class="product-info"><span class="tag">${p.tag}</span><h3>${p.name}</h3><span class="price">${money(p.price)}</span><span class="old-price">${money(p.old)}</span><div class="rating">★★★★★ <span>Curated with care</span></div><div class="card-actions"><button class="btn add" data-add="${p.id}">Add to Cart</button><button class="btn buy" data-buy="${p.id}">Buy Now</button></div></div></article>`).join("")||'<p class="empty">No products found. Try another search.</p>';
}
function toast(msg){let t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),1900)}
function add(id,qty=1){let item=cart.find(x=>x.id===id);if(item)item.qty+=qty;else cart.push({id,qty});save();toast("Added to your cart");}
function openDrawer(title="Your Cart"){ $("#drawerTitle").textContent=title;$("#overlay").classList.remove("hidden");$("#drawer").classList.add("open");renderDrawer()}
function closeDrawer(){$("#drawer").classList.remove("open");$("#overlay").classList.add("hidden")}
function renderDrawer(){
 let rows=cart.map(x=>{let p=products.find(y=>y.id===x.id);return `<div class="cart-line"><div class="cart-thumb">${p.category}</div><div><h4>${p.name}</h4><strong>${money(p.price)}</strong><div class="qty"><button data-dec="${p.id}">−</button>${x.qty}<button data-inc="${p.id}">+</button></div></div><button class="close" data-remove="${p.id}">×</button></div>`}).join("");
 let total=cart.reduce((a,x)=>a+products.find(p=>p.id===x.id).price*x.qty,0);
 $("#drawerContent").innerHTML=cart.length?`${rows}<div class="cart-total"><span>Subtotal</span><span>${money(total)}</span></div><button class="wide" id="checkoutBtn">Proceed to Checkout →</button><p class="empty">Shipping charges, if applicable, are confirmed at checkout.</p>`:'<div class="empty">Your cart is waiting for something lovely. ♡</div>';
}
function showModal(html){$("#modalContent").innerHTML=html;$("#modal").classList.remove("hidden")}
function closeModal(){$("#modal").classList.add("hidden")}
function checkout(){
 closeDrawer();if(!cart.length){toast("Your cart is empty");return}
 let total=cart.reduce((a,x)=>a+products.find(p=>p.id===x.id).price*x.qty,0);
 showModal(`<p class="eyebrow">ALMOST YOURS</p><h2>Delivery details</h2><form id="checkoutForm"><div class="field"><label>Full name</label><input name="name" required autocomplete="name"></div><div class="field"><label>Mobile number</label><input name="phone" required inputmode="numeric" pattern="[0-9]{10}" maxlength="10" placeholder="10-digit mobile number"></div><div class="field"><label>Email (optional)</label><input name="email" type="email"></div><div class="field"><label>Full delivery address</label><textarea name="address" rows="3" required></textarea></div><div class="field"><label>PIN code</label><input name="pin" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6"></div><div class="summary"><b>Order total: ${money(total)}</b><p>Payment gateway is not connected yet. This starter website will not collect or confirm real payments.</p></div><button class="wide" type="submit">Continue to payment setup</button></form>`);
 $("#checkoutForm").onsubmit=e=>{e.preventDefault();toast("Connect a secure backend and Razorpay to accept payments");};
}
document.addEventListener("click",e=>{
 let t=e.target.closest("button");if(!t)return;
 if(t.dataset.add)add(+t.dataset.add);
 if(t.dataset.buy){add(+t.dataset.buy);checkout()}
 if(t.dataset.wish){let id=+t.dataset.wish;wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];save();render();toast("Wishlist updated")}
 if(t.id==="cartBtn")openDrawer();if(t.id==="wishlistBtn"){activeCat="All";searchTerm="";render();toast(wishlist.length?`You have ${wishlist.length} saved item(s)`:"Your wishlist is empty")}
 if(t.id==="closeDrawer"||t.id==="closeModal") {closeDrawer();closeModal()}
 if(t.id==="checkoutBtn")checkout();
 if(t.dataset.inc||t.dataset.dec){let id=+(t.dataset.inc||t.dataset.dec),x=cart.find(y=>y.id===id);x.qty+=t.dataset.inc?1:-1;if(x.qty<=0)cart=cart.filter(y=>y.id!==id);save();renderDrawer()}
 if(t.dataset.remove){cart=cart.filter(x=>x.id!==+t.dataset.remove);save();renderDrawer()}
 if(t.dataset.cat){activeCat=t.dataset.cat;document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("active",c.dataset.cat===activeCat));render()}
});
$("#categoryChips").addEventListener("click",e=>{let b=e.target.closest("[data-cat]");if(b){activeCat=b.dataset.cat;document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("active",c.dataset.cat===activeCat));render()}});
document.querySelectorAll(".categorybar [data-cat]").forEach(a=>a.addEventListener("click",()=>{activeCat=a.dataset.cat;document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("active",c.dataset.cat===activeCat));render()}));
$("#searchBtn").onclick=()=>{searchTerm=$("#searchInput").value.toLowerCase();render();$("#shop").scrollIntoView({behavior:"smooth"})};
$("#searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("#searchBtn").click()});
$("#sortSelect").onchange=render;$("#overlay").onclick=closeDrawer;$("#closeDrawer").onclick=closeDrawer;$("#closeModal").onclick=closeModal;
$("#accountBtn").onclick=()=>showModal('<p class="eyebrow">WELCOME TO AP LOOMORA</p><h2>Customer account</h2><p>Customer login and order history will be enabled after Firebase Authentication is configured.</p><button class="wide" onclick="document.querySelector(\\'#modal\\').classList.add(\\'hidden\\')">Continue shopping</button>');
$("#adminLink").onclick=e=>{e.preventDefault();showModal('<p class="eyebrow">STORE MANAGEMENT</p><h2>Admin panel setup</h2><p>This starter includes the storefront UI. A secure admin dashboard, product upload and order management need Firebase project configuration and access rules before publishing.</p><button class="wide" onclick="document.querySelector(\\'#modal\\').classList.add(\\'hidden\\')">Close</button>')};
$("#year").textContent=new Date().getFullYear();updateCounts();render();