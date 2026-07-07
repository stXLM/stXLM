import { BrowserRouter, Route, Routes } from "react-router-dom";
import { WalletProvider } from "./lib/wallet.js";
import { NavBar } from "./components/NavBar.js";
import { Dashboard } from "./pages/Dashboard.js";
import { Deposit } from "./pages/Deposit.js";
import { Withdraw } from "./pages/Withdraw.js";
import { Unbonds } from "./pages/Unbonds.js";
import { Analytics } from "./pages/Analytics.js";
import "./App.css";

export default function App() {
  return (
    <WalletProvider>
      <BrowserRouter>
        <NavBar />
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/deposit" element={<Deposit />} />
            <Route path="/withdraw" element={<Withdraw />} />
            <Route path="/unbonds" element={<Unbonds />} />
            <Route path="/analytics" element={<Analytics />} />
          </Routes>
        </main>
      </BrowserRouter>
    </WalletProvider>
  );
}
