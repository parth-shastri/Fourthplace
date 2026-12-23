import { motion, useReducedMotion } from "framer-motion";

export default function PageFade({ children }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div initial={{ opacity: 0.85 }} animate={{ opacity: 1 }} exit={{ opacity: 0.85 }} transition={{ duration: reduceMotion ? 0 : 0.2 }}>
      {children}
    </motion.div>
  );
}
