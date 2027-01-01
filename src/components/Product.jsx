import { Link, useParams } from "react-router-dom";
import productsData, { appUrlForThisWeek } from "./productsData";
import ShapeDiverAppIframe from "./ShapeDiverAppIframe";

const Product = () => {
  const { productId } = useParams();
  const product = productsData.find((item) => item.id === productId);

  if (!product) {
    return (
      <div className="text-center py-24 px-4">
        <h1 className="text-3xl text-ink font-semibold mb-4">Product not found</h1>
        <Link to="/" className="text-rust font-semibold hover:underline">
          Back to the shop
        </Link>
      </div>
    );
  }

  const appUrl = appUrlForThisWeek(product.shapediverApp.Weekly_App_URLs);

  return (
    // Fills the space below the header; the configurator takes whatever is left
    <div className="h-full flex flex-col px-4 md:px-9 pb-4">
      <h1 className="text-2xl md:text-3xl text-ink font-semibold mb-1">{product.title}</h1>
      <p className="opacity-70 leading-relaxed max-w-3xl mb-3">{product.summary}</p>
      {!product.acceptOrders && (
        <p className="bg-cream rounded-md px-4 py-2 mb-3">
          Online ordering for this product isn&rsquo;t open yet, and prices shown are examples.{" "}
          <Link to="/contact" className="text-rust underline">Contact us</Link> if you&rsquo;re interested.
        </p>
      )}
      <div className="flex-1 min-h-[500px] bg-gray-100 rounded-md overflow-hidden">
        <ShapeDiverAppIframe
          key={product.id}
          src={appUrl}
          checkout={product.shapediverApp.checkout}
          productId={product.id}
        />
      </div>
    </div>
  );
};

export default Product;
