// Shows one order: its progress and what was bought. Used on the
// "Thank you" page and the "Track order" page.

const STEPS = [
  { key: "received", label: "Order received", text: "We’re checking your design before it goes into production." },
  { key: "production", label: "Being made", text: "Your shelf is being made." },
  { key: "dispatched", label: "Dispatched", text: "Your shelf is on its way." },
  { key: "delivered", label: "Delivered", text: "Enjoy your new shelf!" },
];

// Cutting files are emailed, so there is nothing to make or post
const FILES_STEPS = [
  { key: "received", label: "Order received", text: "We’ll email your cutting list and DXF files to you." },
  { key: "delivered", label: "Files sent", text: "Please check your inbox, and your spam folder." },
];

const formatMoney = (amount, currency) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);

const formatDate = (time) =>
  new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const Progress = ({ status, isFiles }) => {
  if (status === "pending") {
    return <p className="bg-cream rounded-md p-4">We haven’t received the payment for this order yet.</p>;
  }
  if (status === "cancelled") {
    return (
      <p className="bg-cream rounded-md p-4">
        This order has been cancelled. Please contact us if you have any questions.
      </p>
    );
  }

  const steps = isFiles ? FILES_STEPS : STEPS;
  // Files orders have no "being made" or "dispatched" step, so those show as received
  const current = Math.max(steps.findIndex((step) => step.key === status), 0);
  return (
    <ol className="grid gap-4">
      {steps.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step.key} className="flex gap-4">
            <span
              className={`flex-none w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                done ? "bg-rust text-white" : "border border-gray-300 text-gray-400"
              }`}
            >
              {index < current ? "✓" : index + 1}
            </span>
            <div className={done ? "text-ink" : "text-gray-400"}>
              <p className="font-semibold">{step.label}</p>
              {index === current && <p className="opacity-70">{step.text}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

const OrderDetails = ({ order }) => {
  return (
    <div className="border border-gray-200 rounded-md text-left">
      <div className="p-6 border-b border-gray-200 flex flex-wrap justify-between gap-2">
        <div>
          <p className="text-sm opacity-70">Order number</p>
          <p className="text-xl text-ink font-semibold">{order.orderNumber}</p>
        </div>
        <div className="sm:text-right">
          <p className="text-sm opacity-70">Placed on</p>
          <p className="text-ink">{formatDate(order.placedAt)}</p>
        </div>
      </div>

      <div className="p-6 border-b border-gray-200 grid gap-4">
        <Progress status={order.status} isFiles={order.isFiles} />
        {order.statusNote && <p className="bg-cream rounded-md p-4">{order.statusNote}</p>}
        {order.trackingUrl && (
          <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="text-rust font-semibold hover:underline">
            Track your delivery &rarr;
          </a>
        )}
      </div>

      <div className="p-6 grid gap-2">
        <div className="flex justify-between gap-4">
          <p className="text-ink font-semibold">
            {order.product} {order.quantity > 1 && `× ${order.quantity}`}
          </p>
          <p className="text-ink font-semibold">{formatMoney(order.total, order.currency)}</p>
        </div>
        {order.details && <p className="opacity-70">{order.details}</p>}
        {order.deliverTo && <p className="opacity-70">Delivering to {order.deliverTo}</p>}
        {order.designUrl && (
          <a href={order.designUrl} target="_blank" rel="noreferrer" className="text-rust font-semibold hover:underline">
            View your design &rarr;
          </a>
        )}
      </div>
    </div>
  );
};

export default OrderDetails;
