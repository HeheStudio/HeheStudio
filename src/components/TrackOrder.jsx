import { useState } from "react";
import { Link } from "react-router-dom";
import OrderDetails from "./OrderDetails";

// Customers look up an order with their order number and email (no account needed)
const TrackOrder = () => {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const res = await fetch("/.netlify/functions/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, email }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Something went wrong, please try again");
      setOrder(body.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-4 sm:mx-auto my-10">
      <h1 className="text-3xl text-ink font-semibold mb-2">Track your order</h1>
      <p className="opacity-70 mb-6">
        Enter the order number from your confirmation and the email you used at checkout.
      </p>

      <form onSubmit={handleSubmit} className="grid gap-4 mb-8">
        <label className="grid gap-1">
          <span className="text-sm font-medium text-gray-700">Order number</span>
          <input
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="HD-XXXXXXXX"
            required
            className="p-2 border border-gray-300 rounded-md uppercase focus:outline-none focus:border-ink"
          />
        </label>
        <label className="grid gap-1">
          <span className="text-sm font-medium text-gray-700">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="p-2 border border-gray-300 rounded-md focus:outline-none focus:border-ink"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="bg-rust text-white font-semibold py-3 rounded-md transition duration-200 hover:bg-ink disabled:opacity-60"
        >
          {loading ? "Looking up your order…" : "Find my order"}
        </button>
      </form>

      {error && (
        <p className="text-red-600 mb-6">
          {error}. If you placed your order in the last minute, please try again shortly, or{" "}
          <Link to="/contact" className="underline">contact us</Link>.
        </p>
      )}
      {order && <OrderDetails order={order} />}
    </div>
  );
};

export default TrackOrder;
