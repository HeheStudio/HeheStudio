import { Link } from "react-router-dom"
import logo from "/logo.png"

const Navbar = () => {
  return (
    <nav className="px-4 md:px-9 py-4 md:py-6 flex flex-wrap justify-between items-center gap-x-6 gap-y-2">
      {/* Logo and name */}
      <Link
        to="/"
        className="relative flex items-center gap-3 text-ink pl-3 pr-10 md:pl-4 md:pr-14"
        aria-label="Hehe Design home"
      >
        {/* Four corner marks outlining a rectangle around the logo */}
        <span className="absolute top-0 left-0 w-4 h-4 md:w-5 md:h-5 border-t-2 border-l-2 border-ink" aria-hidden="true" />
        <span className="absolute top-0 right-0 w-4 h-4 md:w-5 md:h-5 border-t-2 border-r-2 border-ink" aria-hidden="true" />
        <span className="absolute bottom-0 left-0 w-4 h-4 md:w-5 md:h-5 border-b-2 border-l-2 border-ink" aria-hidden="true" />
        <span className="absolute bottom-0 right-0 w-4 h-4 md:w-5 md:h-5 border-b-2 border-r-2 border-ink" aria-hidden="true" />
        <img className="w-14 h-14 md:w-20 md:h-20" src={logo} alt="" />
        <span className="text-[1.75rem] md:text-[2.625rem] font-semibold tracking-wider">
          Hehe<span className="text-rust mr-1.5 md:mr-2" aria-hidden="true">.</span>Design
        </span>
      </Link>

      {/* Links */}
      <div className="flex gap-6 text-lg text-ink">
        <Link to="/" className="hover:text-rust">Shop</Link>
        <Link to="/orders" className="hover:text-rust">Track order</Link>
        <Link to="/about" className="hover:text-rust">About</Link>
        <Link to="/contact" className="hover:text-rust">Contact</Link>
      </div>
    </nav>
  )
}

export default Navbar
