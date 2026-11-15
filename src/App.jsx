
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./components/Home";
import Product from "./components/Product";
import About from "./components/About";
import Contact from "./components/Contact";
import OrderSuccess from "./components/OrderSuccess";
import TrackOrder from "./components/TrackOrder";

import { Routes, Route, useMatch } from "react-router-dom";

const App = () => {
  // On product pages the header and configurator fill exactly one screen,
  // so the whole configurator is visible without scrolling
  const fullScreen = useMatch("/products/:productId");

  return (
    <div className="flex flex-col min-h-screen">
      <div className={fullScreen ? "flex flex-col h-dvh" : "contents"}>
      <Navbar />
      <main className={fullScreen ? "flex-1 min-h-0" : "flex-grow"}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products/:productId" element={<Product />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/order/success" element={<OrderSuccess />} />
          <Route path="/orders" element={<TrackOrder />} />
        </Routes>
      </main>
      </div>
      <Footer />
    </div>
  );
};

export default App;
