import { NavLink } from "react-router-dom";
import { useWallet } from "../lib/wallet.js";
import { formatAddress } from "../lib/format.js";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/deposit", label: "Deposit" },
  { to: "/withdraw", label: "Withdraw" },
  { to: "/unbonds", label: "Unbonds" },
  { to: "/analytics", label: "Analytics" },
];

export function NavBar() {
  const { address, connecting, error, connect, disconnect } = useWallet();

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <img src="/logo.svg" alt="" width="26" height="26" />
        stXLM
      </div>
      <nav className="navbar-links">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            end={link.to === "/"}
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
      <div className="navbar-wallet">
        {error && <span className="wallet-error">{error}</span>}
        {address ? (
          <button type="button" onClick={disconnect} title={address}>
            {formatAddress(address)}
          </button>
        ) : (
          <button type="button" onClick={connect} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect Wallet"}
          </button>
        )}
      </div>
    </header>
  );
}
