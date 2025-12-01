import "./css/App.css";
import Home from "./Pages/Home";
import Favorite from "./Pages/Favorite";
import NavBar from "./components/NavBar";
import { Routes, Route } from "react-router-dom";
function App() {
  return (
    <div>
      <NavBar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/Favorite" element={<Favorite />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
