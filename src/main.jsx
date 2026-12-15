import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import "aos/dist/aos.css";
import AOS from "aos";


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
AOS.init({
  duration: 600,
  easing: "ease-out-cubic",
  once: true,        // animate only the first time — don't replay on scroll-up
  offset: 40,        // trigger a little before the element hits the viewport
  disable: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
});