// ---------------- GLOBAL VARIABLES ----------------
let foodData = [];
let filteredData = [];
let cart = [];
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

// ---------------- ELEMENT REFERENCES ----------------
const loading = document.getElementById("loading");
const toast = document.getElementById("toast");
const featuredFoods = document.getElementById("featuredFoods");
const menuFoods = document.getElementById("menuFoods");
const searchBar = document.getElementById("searchBar");

// ---------------- LOADER ----------------
function showLoader() { loading.style.display = "flex"; }
function hideLoader() { loading.style.display = "none"; }

// ---------------- TOAST ----------------
function showToast(message) {
  toast.innerText = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
}

// ---------------- API FETCH ----------------
async function loadFoodData() {
  showLoader();
  try {
    const res = await fetch("https://www.themealdb.com/api/json/v1/1/search.php?s=");
    const data = await res.json();
    foodData = data.meals.map(meal => ({
      id: meal.idMeal,
      name: meal.strMeal,
      image: meal.strMealThumb,
      description: meal.strInstructions,
      price: (Math.random() * 20 + 5).toFixed(2), // random price
      category: getCategory(meal.strMeal) // mapping to Pizza/Burger/Sandwich
    }));
    filteredData = foodData;

    displayFeaturedFoods();
    if (menuFoods) displayMenuFoods();
  } catch (err) {
    console.error("API error:", err);
  }
  hideLoader();
}

// ---------------- CATEGORY LOGIC 
function getCategory(name) {
  const lower = name.toLowerCase();
  if (lower.includes("pizza")) return "pizza";
  if (lower.includes("burger")) return "burger";
  if (lower.includes("sandwich") || lower.includes("sub") || lower.includes("club")) return "sandwich";
  return "other";
}

// ---------------- FOOD CARD UI ----------------
function createFoodCard(food) {
  const isFav = favorites.includes(food.id);
  const rating = (Math.random() * 2 + 3).toFixed(1); 

  return `
    <div class="food-card">
      <img src="${food.image}" alt="${food.name}">
      <h3>${food.name}</h3>
      <p>${food.description.substring(0, 60)}...</p>
      <div class="rating">⭐ ${rating}</div>
      <div class="price">${food.price} $</div>
      <button class="btn-primary" onclick="addToCart('${food.id}')">Add to Cart</button>
      <span class="fav ${isFav ? "active" : ""}" onclick="toggleFavorite('${food.id}')">♥</span>
    </div>
  `;
}

// ---------------- DISPLAY FEATURED FOODS (HOME) ----------------
function displayFeaturedFoods() {
  if (!featuredFoods) return;
  const randomItems = foodData.sort(() => 0.5 - Math.random()).slice(0, 6);
  featuredFoods.innerHTML = randomItems.map(createFoodCard).join("");
}

// ---------------- DISPLAY MENU FOODS ----------------
function displayMenuFoods() {
  menuFoods.innerHTML = filteredData.length
    ? filteredData.map(createFoodCard).join("")
    : `<p>No items found</p>`;
}

// ---------------- CATEGORY FILTER BUTTONS ----------------
const categoryBtns = document.querySelectorAll(".filter-btn");
categoryBtns.forEach(btn =>
  btn.addEventListener("click", () => {
    categoryBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    const category = btn.dataset.category;
    filteredData =
      category === "all"
        ? foodData
        : foodData.filter(food => food.category === category);

    displayMenuFoods();
  })
);

// ---------------- SEARCH ----------------
if (searchBar) {
  searchBar.addEventListener("input", (e) => {
    const search = e.target.value.toLowerCase();
    filteredData = foodData.filter(food => food.name.toLowerCase().includes(search));
    displayMenuFoods();
  });
}

// ---------------- FAVORITES ----------------
function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter(fid => fid !== id);
    showToast("Removed from favorites");
  } else {
    favorites.push(id);
    showToast("Added to favorites");
  }
  localStorage.setItem("favorites", JSON.stringify(favorites));
  if (featuredFoods) displayFeaturedFoods();
  if (menuFoods) displayMenuFoods();
}

// ------------------------------------------------------
// --------------------- CART LOGIC ---------------------
// ------------------------------------------------------
function addToCart(id) {
  const item = foodData.find(f => f.id === id);
  const existing = cart.find(c => c.id === id);

  existing ? existing.qty++ : cart.push({ ...item, qty: 1 });

  saveCart();
  updateCartUI();
  showToast("Added to cart");
}

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
}

function loadCart() {
  cart = JSON.parse(localStorage.getItem("cart")) || [];
  updateCartUI();
}

function updateCartUI() {
  const cartItems = document.getElementById("cartItems");
  const cartTotal = document.getElementById("cartTotal");
  const cartCount = document.querySelector(".cart-count");

  if (!cartItems) return;

  if (!cart.length) {
    cartItems.innerHTML = `<p class="empty-cart-message">Your cart is empty</p>`;
  } else {
    cartItems.innerHTML = cart
      .map(
        item => `
      <div class="cart-item">
        <img src="${item.image}">
        <div>
          <h4>${item.name}</h4>
          <p>${item.price}$ × ${item.qty}</p>
        </div>
        <div class="qty-controls">
          <button onclick="changeQty('${item.id}', -1)">−</button>
          <button onclick="changeQty('${item.id}', 1)">+</button>
        </div>
      </div>
    `
      )
      .join("");
  }

  const total = cart.reduce((sum, item) => sum + item.qty * item.price, 0);
  cartTotal.innerText = total.toFixed(2);
  cartCount.innerText = cart.reduce((sum, item) => sum + item.qty, 0);
}

function changeQty(id, amount) {
  const item = cart.find(c => c.id === id);
  item.qty += amount;
  if (item.qty <= 0) cart = cart.filter(c => c.id !== id);
  saveCart();
  updateCartUI();
}

// ---------------- CART MODAL ----------------
const cartModal = document.getElementById("cartModal");
const cartLink = document.getElementById("cartLink");
const closeCart = document.getElementById("closeCart");

if (cartLink) cartLink.addEventListener("click", () => cartModal.style.display = "block");
if (closeCart) closeCart.addEventListener("click", () => cartModal.style.display = "none");

// ---------------- CHECKOUT ----------------
const checkoutBtn = document.getElementById("checkoutBtn");
if (checkoutBtn)
  checkoutBtn.addEventListener("click", () => {
    if (!cart.length) return showToast("Cart is empty");
    showToast("Order placed successfully!");
    cart = [];
    saveCart();
    updateCartUI();
  });

// ---------------- MOBILE MENU ----------------
const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");
if (menuToggle) menuToggle.addEventListener("click", () => navMenu.classList.toggle("active"));

// ---------------- INIT ----------------
document.addEventListener("DOMContentLoaded", () => {
  loadCart();
  loadFoodData();
});
