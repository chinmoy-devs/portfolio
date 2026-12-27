"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { FaWhatsapp } from "react-icons/fa";
import { X, Send } from "lucide-react";
import { PROFILE } from "@/data/profile";

export default function WhatsAppWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isWidgetVisible, setIsWidgetVisible] = useState(true);
  // The bubble greets once, then leaves so that it does not cover the page
  const [greeting, setGreeting] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setGreeting(false), 9000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (!isWidgetVisible) {
      timer = setTimeout(() => {
        setIsWidgetVisible(true);
      }, 60000); // 1 minute
    }
    return () => clearTimeout(timer);
  }, [isWidgetVisible]);

  // It would cover the buttons of the admin panel
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  const handleSend = () => {
    if (message.trim()) {
      const url = `https://wa.me/${PROFILE.whatsapp}?text=${encodeURIComponent(message)}`;
      window.open(url, "_blank");
      setMessage(""); // Clear message
      setIsOpen(false); // Close widget
    }
  };

  return (
    <AnimatePresence>
      {isWidgetVisible && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20, scale: 0.9 }}
          className="whatsapp-widget fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50 flex flex-col items-end gap-3 pointer-events-none"
        >
          {/* Chat Box */}
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                className="w-[300px] sm:w-[320px] bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-neutral-200 dark:border-white/10 overflow-hidden pointer-events-auto flex flex-col"
              >
                {/* Header */}
                <div className="bg-[#028bef] p-4 flex items-center justify-between text-white">
                  <div className="flex items-center gap-3">
                    <FaWhatsapp size={24} />
                    <div>
                      <h3 className="font-semibold text-sm">Chinmoy Datta</h3>
                      <p className="text-xs">Typically replies quickly</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsOpen(false)}
                    className="p-1 hover:bg-white/20 rounded-full transition-colors cursor-pointer"
                    aria-label="Close Chat"
                  >
                    <X size={18} />
                  </button>
                </div>
                
                {/* Body */}
                <div className="p-4 bg-neutral-50 dark:bg-neutral-900/50 min-h-[120px] flex flex-col gap-3">
                  <div className="bg-white dark:bg-neutral-800 p-3 rounded-2xl rounded-tl-sm text-sm text-neutral-700 dark:text-neutral-200 shadow-sm self-start max-w-[85%] border border-neutral-100 dark:border-white/5">
                    Hi there! How can I help you today?
                  </div>
                </div>

                {/* Input Area */}
                <div className="p-3 bg-white dark:bg-neutral-900 border-t border-neutral-100 dark:border-white/10 flex items-end gap-2">
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Type a message..."
                    className="w-full bg-neutral-100 dark:bg-white/5 border border-transparent rounded-xl px-3 py-2.5 text-sm text-neutral-700 dark:text-neutral-200 focus:ring-2 focus:ring-[#028bef] outline-none! resize-none min-h-[44px] max-h-[100px]"
                    rows={1}
                  />
                  <button
                    onClick={handleSend}
                    disabled={!message.trim()}
                    className="p-2.5 bg-[#028bef] text-white rounded-xl hover:bg-[#0279d1] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 cursor-pointer"
                    aria-label="Send Message"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Button / Tooltip */}
          <AnimatePresence>
            {!isOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-end gap-3 pointer-events-none"
              >
                {/* Tooltip-style message bubble */}
                {greeting && <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="relative hidden md:block bg-white dark:bg-neutral-800 text-neutral-800 dark:text-white pl-4 pr-10 py-2.5 rounded-2xl rounded-br-none shadow-lg border border-neutral-200 dark:border-white/10 text-sm font-medium pointer-events-auto cursor-pointer"
                  onClick={() => setIsOpen(true)}
                >
                  Need help? Chat with me!
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsWidgetVisible(false);
                    }}
                    className="absolute right-1.5 top-1/2 -tranneutral-y-1/2 p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-full transition-colors text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                    aria-label="Close Widget"
                    title="Hide Widget for 1 min"
                  >
                    <X size={14} />
                  </button>
                </motion.div>}

                {/* Floating Button */}
                <motion.button
                  onClick={() => setIsOpen(true)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ 
                    type: "spring",
                    stiffness: 260,
                    damping: 20
                  }}
                  className="relative flex items-center justify-center w-14 h-14 ring-2 ring-white bg-[#028bef] text-white rounded-full shadow-[0_4px_14px_0_rgba(2,139,239,0.4)] hover:shadow-[0_6px_20px_rgba(2,139,239,0.3)] transition-all pointer-events-auto cursor-pointer"
                  aria-label="Open Chat"
                >
                  <FaWhatsapp size={32} className="relative z-10" />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
