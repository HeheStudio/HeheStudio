import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import productsData from "./productsData";
import ShapeDiverAppIframe from "./ShapeDiverAppIframe";

const Product = () => {
  const { productId } = useParams();
  const product = productsData.find((item) => item.id === productId);

  // Try My_App_URL first, then each backup in turn if a model doesn't load
  const appUrls = product
    ? [product.shapediverApp.My_App_URL, ...(product.shapediverApp.Backup_App_URLs ?? [])]
    : [];
  const [urlIndex, setUrlIndex] = useState(0);
  const appUrl = appUrls[urlIndex];
  const tryNextUrl = useCallback(() => setUrlIndex((index) => index + 1), []);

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

  return (
    // Fills the space below the header; the configurator takes whatever is left
    <div className="h-full flex flex-col px-4 md:px-9 pb-4">
      <h1 className="text-2xl md:text-3xl text-ink font-semibold mb-1">{product.title}</h1>
      <p className="opacity-70 leading-relaxed max-w-3xl mb-3">{product.summary}</p>
      <div className="flex-1 min-h-[500px] bg-gray-100 rounded-md overflow-hidden">
        {appUrl ? (
          <ShapeDiverAppIframe
            key={appUrl}
            src={appUrl}
            checkout={product.shapediverApp.checkout}
            onFailed={tryNextUrl}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 p-6">
            <p className="text-xl text-ink font-semibold">The configurator is unavailable right now</p>
            <p className="opacity-70 max-w-md">
              Please try again later, or{" "}
              <Link to="/contact" className="text-rust underline">contact us</Link> and we&apos;ll
              help you design your shelf.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Product;
