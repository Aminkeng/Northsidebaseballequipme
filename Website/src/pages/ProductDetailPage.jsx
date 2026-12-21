import { Link, useParams } from "react-router-dom";
import { currencyRates } from "../lib/data.js";

export default function ProductDetailPage({ products, currency, onAddToCart }) {
  const { productId } = useParams();
  const product = products.find((item) => String(item.id) === productId);

  if (!product) {
    return (
      <section className="wrap sec page product-not-found">
        <span className="eyebrow">Product details</span>
        <h1>Product not found</h1>
        <p>This product may no longer be in the catalog.</p>
        <Link className="btn" to="/#products">Back to shop</Link>
      </section>
    );
  }

  const formatPrice = (price) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "JPY" ? 0 : 2,
    }).format(price * currencyRates[currency]);

  return (
    <section className="wrap sec page product-page">
      <Link className="product-back-link" to="/#products">← Back to shop</Link>
      <article className="product-detail-layout">
        <div className="product-detail-image" style={{ "--h": product.hue }}>
          <img src={product.image} alt={product.imageAlt} />
          {product.badge && <span className="product-badge">{product.badge}</span>}
        </div>

        <div className="product-detail-copy">
          <span className="eyebrow">{product.cat}</span>
          <p className="product-detail-brand">{product.brand}</p>
          <h1>{product.name}</h1>
          <p className="product-detail-description">
            {product.detail || "No additional product specifications are listed."}
          </p>

          <dl className="product-facts">
            <div>
              <dt>Category</dt>
              <dd>{product.cat}</dd>
            </div>
            <div>
              <dt>Brand</dt>
              <dd>{product.brand}</dd>
            </div>
            <div>
              <dt>Availability</dt>
              <dd className={product.inStock === false ? "out-of-stock" : "in-stock"}>
                {product.inStock === false ? "Out of stock" : "In stock"}
              </dd>
            </div>
            <div>
              <dt>Customer rating</dt>
              <dd>★ {product.rating}</dd>
            </div>
          </dl>

          <div className="product-detail-price">
            <strong>{formatPrice(product.price)}</strong>
            {product.oldPrice && <s>{formatPrice(product.oldPrice)}</s>}
          </div>
          <button
            className="btn product-detail-add"
            type="button"
            onClick={() => onAddToCart(product.id)}
            disabled={product.inStock === false}
          >
            {product.inStock === false ? "Out of stock" : "Add to cart"}
          </button>
        </div>
      </article>
    </section>
  );
}
