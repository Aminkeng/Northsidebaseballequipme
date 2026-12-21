import { useState } from "react";
import HeroSlider from "../components/HeroSlider";
import ProductCard from "../components/ProductCard";
import { buyingGuides, categories, features } from "../lib/data";

export default function Home({ currency, products, onAddToCart }) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("featured");
  const productCategories = ["All", ...new Set(products.map((product) => product.cat))];
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProducts = products
    .filter((product) => {
      const matchesCategory = selectedCategory === "All" || product.cat === selectedCategory;
      const matchesSearch =
        !normalizedQuery ||
        `${product.name} ${product.cat} ${product.brand} ${product.detail} ${product.badge}`
          .toLowerCase()
          .includes(normalizedQuery);

      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortOrder === "price-low") return a.price - b.price;
      if (sortOrder === "price-high") return b.price - a.price;
      if (sortOrder === "rating") return b.rating - a.rating;
      return a.id - b.id;
    });

  return (
    <>
      <section className="shop-toolbar" aria-label="Browse products">
        <div className="wrap shop-toolbar-in">
          <nav className="category-nav" aria-label="Product categories">
            {productCategories.map((category) => (
              <button
                key={category}
                type="button"
                className={selectedCategory === category ? "category-link active" : "category-link"}
                aria-pressed={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
              >
                {category === "All" ? "All products" : category}
              </button>
            ))}
          </nav>
          <label className="shop-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              aria-label="Search shopping items"
              placeholder="Search bats, gloves, brands..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </label>
        </div>
      </section>

      <HeroSlider />

      <section className="wrap trust">
        {["Gear for every position", "Find the right fit", "Practice to game day", "Built for ballplayers"].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </section>

      <section className="wrap sec">
        <div className="section-head">
          <div>
            <span className="eyebrow">Find your fit</span>
            <h2>Shop baseball gear</h2>
          </div>
          <a href="#products" className="text-link">View all products</a>
        </div>
        <div className="grid cats">
          {categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              className="cat"
              style={{ "--h": c.hue }}
              onClick={() => {
                setSelectedCategory(c.name);
                document.querySelector("#products")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <span className="cat-tag">{products.filter((product) => product.cat === c.name).length} styles</span>
              <strong>{c.name}</strong>
              <span>Explore equipment</span>
            </button>
          ))}
        </div>
      </section>

      <section className="wrap sec stats-strip">
        <div>
          <strong>Find</strong>
          <span>the right equipment for your position</span>
        </div>
        <div>
          <strong>Compare</strong>
          <span>materials, sizes, and key specs</span>
        </div>
        <div>
          <strong>Get set</strong>
          <span>for practice, league play, and game day</span>
        </div>
      </section>

      <section id="products" className="wrap sec">
        <div className="section-head">
          <div>
            <span className="eyebrow">Shop the lineup</span>
            <h2>Baseball essentials</h2>
          </div>
          <div className="product-controls">
            <label className="sort-control">
              <span>Sort by</span>
              <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
                <option value="featured">Featured</option>
                <option value="rating">Top rated</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </label>
            <span className="product-count" aria-live="polite">
              {filteredProducts.length} {filteredProducts.length === 1 ? "item" : "items"}
            </span>
          </div>
        </div>
        {filteredProducts.length > 0 ? (
          <div className="grid prods">
            {filteredProducts.map((p) => (
              <ProductCard
                key={p.id}
                p={p}
                currency={currency}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        ) : (
          <p className="empty-products">No products match your search. Try another name or category.</p>
        )}
      </section>

      <section className="band">
        <div className="wrap sec">
          <div className="section-head light">
            <div>
              <span className="eyebrow">Play your way</span>
              <h2>Gear up with confidence</h2>
            </div>
          </div>
          <div className="grid feats">
            {features.map(([t, d]) => (
              <div key={t} className="feature-box">
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap sec">
        <div className="section-head">
          <div>
            <span className="eyebrow">From the dugout</span>
            <h2>Made for the love of the game</h2>
          </div>
        </div>
        <div className="grid tests">
          {buyingGuides.map(([title, description]) => (
            <article key={title} className="buying-guide">
              <span className="eyebrow">Quick guide</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
