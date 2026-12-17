import { MotionConfig } from 'framer-motion';
import "./fonts.css";
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user" skipAnimations={document.documentElement.hasAttribute("data-export")}><App /></MotionConfig>
  </StrictMode>
);
