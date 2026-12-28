import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "@/pages/Home";
import { ImagePage } from "@/pages/ImagePage";
import { Navbar } from "@/components/Navbar";
import { PlayerBar } from "@/components/PlayerBar";
import { useMusicStore } from "@/store/musicStore";

export default function App() {
  const hasCurrentTrack = useMusicStore((state) => Boolean(state.currentTrack));

  return (
    <Router>
      <Navbar />
      <div className={hasCurrentTrack ? "pt-16 pb-24" : "pt-16"}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/image" element={<ImagePage />} />
        </Routes>
      </div>
      <PlayerBar />
    </Router>
  );
}