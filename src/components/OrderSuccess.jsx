import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import OrderDetails from "./OrderDetails";

// Stripe sends customers here after a successful payment
const OrderSuccess = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/.netlify/functions/order?session_id=${encodeURIComponent(sessionId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => body && setOrder(body.order))
      .catch(() => {});
  }, [sessionId]);

  return (
    <div className="max-w-xl mx-4 sm:mx-auto py-16 text-center">
      <h1 className="text-3xl text-ink font-semibold mb-4">Thank you for your order</h1>
      <p className="opacity-70 mb-8">
        Your payment was successful. {order?.isFiles
          ? "We’ll email your cutting list and DXF files to you."
          : "We’ll email you a receipt and be in touch about production and delivery of your order."}
        {order?.orderNumber && (
          <>
            {" "}Keep your order number <strong className="text-ink">{order.orderNumber}</strong> to{" "}
            <Link to="/orders" className="text-rust underline">track your order</Link>.
          </>
        )}
      </p>
      {order && (
        <div className="mb-8">
          <OrderDetails order={order} />
        </div>
      )}
      <Link to="/" className="btn">
        Back to the shop
      </Link>
    </div>
  );
};

export default OrderSuccess;
