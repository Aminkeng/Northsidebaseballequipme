import { useEffect, useRef, useState } from "react";
import { Routes, Route, Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ChatButton from "./components/ChatButton.jsx";
import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Services from "./pages/Service.jsx";
import Contact from "./pages/Contact.jsx";
import Shipping from "./pages/Shipping.jsx";
import FAQ from "./pages/FAQ.jsx";
import Cart from "./pages/Cart.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import AccountPage from "./pages/AccountPage.jsx";
import ShipmentTracking from "./pages/ShipmentTracking.jsx";
import FulfillmentPage from "./pages/FulfillmentPage.jsx";
import ProductDetailPage from "./pages/ProductDetailPage.jsx";
import { products as initialProducts } from "./lib/data.js";
import { getProducts, getSession, logOut } from "./lib/api.js";

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const navigate = useNavigate();
  const [currency, setCurrency] = useState("USD");
  const [user, setUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [products, setProducts] = useState(initialProducts);
  const [catalogError, setCatalogError] = useState("");
  const [cart, setCart] = useState({});
  const [cartNotice, setCartNotice] = useState(null);
  const cartNoticeTimer = useRef(null);
  const cartNoticeSequence = useRef(0);
  const sessionGeneration = useRef(0);
  const [theme, setTheme] = useState(() =>
    window.localStorage.getItem("theme") === "dark" ? "dark" : "light",
  );
  const cartCount = Object.values(cart).reduce((total, quantity) => total + quantity, 0);

  useEffect(() => {
    let active = true;
    getProducts().then(
      (liveProducts) => {
        if (active) setProducts(liveProducts);
      },
      (error) => {
        if (active) setCatalogError(error.message);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const generation = sessionGeneration.current;
    getSession().then(
      ({ user: currentUser, accountsAvailable }) => {
        if (active && generation === sessionGeneration.current) {
          setUser(currentUser);
          if (!accountsAvailable) {
            setAuthError("MongoDB is not configured. The catalog is available, but sign-up, order inquiries, and customer history need the API's MongoDB settings.");
          }
        }
      },
      (error) => {
        if (active) {
          console.error("Could not restore the customer session:", error);
          setAuthError(`Could not check your account session: ${error.message}`);
        }
      },
    ).finally(() => {
      if (active) setSessionLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  function updateUser(currentUser) {
    sessionGeneration.current += 1;
    setAuthError("");
    setUser(currentUser);
  }

  function addToCart(productId) {
    const product = products.find((item) => item.id === productId);
    if (!product || product.inStock === false) return;
    setCart((currentCart) => ({
      ...currentCart,
      [productId]: (currentCart[productId] || 0) + 1,
    }));
    setCartNotice({ id: ++cartNoticeSequence.current, productName: product.name });
    window.clearTimeout(cartNoticeTimer.current);
    cartNoticeTimer.current = window.setTimeout(() => setCartNotice(null), 2600);
  }

  function setCartQuantity(productId, quantity) {
    setCart((currentCart) => {
      const nextCart = { ...currentCart };
      if (quantity <= 0) delete nextCart[productId];
      else nextCart[productId] = quantity;
      return nextCart;
    });
  }

  async function handleLogout() {
    try {
      await logOut();
      updateUser(null);
      navigate("/");
    } catch (error) {
      setAuthError(`Could not log out: ${error.message}`);
    }
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(
    () => () => window.clearTimeout(cartNoticeTimer.current),
    [],
  );

  return (
    <>
      <div className="ticker">
        <div className="ticker-track">
          <span>Storefront preview · Imported baseball equipment catalog · Gear up for game day</span>
          <span aria-hidden="true">Storefront preview · Imported baseball equipment catalog · Gear up for game day</span>
        </div>
      </div>
      <Navbar
        currency={currency}
        onCurrencyChange={setCurrency}
        cartCount={cartCount}
        user={user}
        onLogout={handleLogout}
        theme={theme}
        onThemeToggle={() => setTheme((currentTheme) => currentTheme === "dark" ? "light" : "dark")}
      />
      <ScrollManager />
      <main>
        {catalogError && (
          <p className="api-error wrap" role="alert">
            The live catalog could not be loaded. Showing the saved catalog instead. {catalogError}
          </p>
        )}
        {authError && <p className="api-error wrap" role="alert">{authError}</p>}
        <Routes>
          <Route path="/" element={<Home currency={currency} products={products} onAddToCart={addToCart} />} />
          <Route
            path="/products/:productId"
            element={
              <ProductDetailPage
                products={products}
                currency={currency}
                onAddToCart={addToCart}
              />
            }
          />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/contact" element={<Contact />} />
          <Route
            path="/login"
            element={<AuthPage mode="login" user={user} onAuthenticated={updateUser} />}
          />
          <Route
            path="/signup"
            element={<AuthPage mode="signup" user={user} onAuthenticated={updateUser} />}
          />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route
            path="/reset-password"
            element={<ResetPasswordPage onPasswordReset={() => updateUser(null)} />}
          />
          <Route path="/account" element={<AccountPage user={user} sessionLoading={sessionLoading} />} />
          <Route
            path="/track"
            element={<ShipmentTracking user={user} sessionLoading={sessionLoading} />}
          />
          <Route path="/fulfillment" element={<FulfillmentPage />} />
          <Route path="/shipping" element={<Shipping />} />
          <Route path="/faq" element={<FAQ />} />
          <Route
            path="/cart"
            element={
              <Cart
                currency={currency}
                user={user}
                sessionLoading={sessionLoading}
                items={products.filter((product) => cart[product.id])}
                quantities={cart}
                onQuantityChange={setCartQuantity}
                onRemove={(productId) => setCartQuantity(productId, 0)}
              />
            }
          />
        </Routes>
      </main>
      <Footer />
      <ChatButton />
      {cartNotice && (
        <div
          key={cartNotice.id}
          className="cart-toast"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="cart-toast-icon" aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <path d="m4 10 4 4 8-8" />
            </svg>
          </span>
          <span className="cart-toast-copy">
            <strong>Added to cart</strong>
            <span>{cartNotice.productName}</span>
          </span>
          <Link to="/cart" className="cart-toast-link">View cart</Link>
        </div>
      )}
    </>
  );
}
