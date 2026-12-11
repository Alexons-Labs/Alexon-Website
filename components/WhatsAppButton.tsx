"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { PHONE } from "@/lib/nav";

const TEXT = "Hi Alexons, I'd like to talk about a project.";
const HREF = `https://wa.me/91${PHONE}?text=${encodeURIComponent(TEXT)}`;

/**
 * A WhatsApp shortcut in the bottom corner: many visitors would rather
 * message than fill in a form. It waits until the first screen has been
 * scrolled past (so it never sits on a hero), and steps aside at the very
 * end of the page where the footer and the next-page link take over.
 */
export default function WhatsAppButton() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const end = document.documentElement.scrollHeight - window.innerHeight;
      setShow(y > window.innerHeight * 0.6 && y < end - window.innerHeight * 1.2);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  return (
    <a
      href={HREF}
      target="_blank"
      rel="noreferrer noopener"
      aria-label="Chat with Alexons on WhatsApp"
      tabIndex={show ? undefined : -1}
      aria-hidden={show ? undefined : true}
      onClick={() => track("WhatsApp opened", { page: pathname })}
      className={`group fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex h-14 items-center gap-0 overflow-hidden rounded-full bg-[#25D366] pr-[14px] pl-[14px] text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,0.45)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] md:right-6 md:bottom-6 ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
      }`}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="currentColor">
        <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.04 21.5h-.01a9.45 9.45 0 0 1-4.82-1.32l-.35-.21-3.58.94.96-3.49-.23-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.22 4.25-9.47 9.48-9.47a9.4 9.4 0 0 1 6.7 2.78 9.4 9.4 0 0 1 2.77 6.7c0 5.23-4.25 9.47-9.47 9.47m8.06-17.53A11.32 11.32 0 0 0 12.04.63C5.76.63.65 5.74.65 12.02c0 2.01.52 3.97 1.52 5.69L.55 23.6l6.04-1.58a11.36 11.36 0 0 0 5.44 1.39h.01c6.28 0 11.39-5.11 11.39-11.39 0-3.04-1.18-5.9-3.33-8.05" />
      </svg>
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium transition-[max-width,margin] duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:ml-2.5 group-hover:max-w-[10rem] group-focus-visible:ml-2.5 group-focus-visible:max-w-[10rem]">
        Chat on WhatsApp
      </span>
    </a>
  );
}
