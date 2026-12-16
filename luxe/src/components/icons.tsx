import type { SVGProps } from "react";

const base = (p: SVGProps<SVGSVGElement>) => ({ width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, ...p });

export const IconBag = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M5 8h14l-1 12.5a1 1 0 0 1-1 .5H7a1 1 0 0 1-1-.5L5 8Z" /><path d="M9 10V6.5a3 3 0 0 1 6 0V10" /></svg>);
export const IconHeart = ({ filled, ...p }: SVGProps<SVGSVGElement> & { filled?: boolean }) => (<svg {...base(p)} fill={filled ? "currentColor" : "none"}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" /></svg>);
export const IconSearch = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>);
export const IconUser = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" /></svg>);
export const IconClose = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const IconMenu = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M4 8h16M4 16h10" /></svg>);
export const IconArrow = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M4 12h16M14 6l6 6-6 6" /></svg>);
export const IconPlus = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M12 5v14M5 12h14" /></svg>);
export const IconMinus = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M5 12h14" /></svg>);
export const IconCompare = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M8 4v16M16 4v16M4 8h8M12 16h8" /></svg>);
export const IconPin = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></svg>);
export const IconPhone = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M6.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z" /></svg>);
export const IconClock = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>);
export const IconStar = ({ filled, ...p }: SVGProps<SVGSVGElement> & { filled?: boolean }) => (<svg {...base(p)} fill={filled ? "currentColor" : "none"}><path d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.6-5 2.6.9-5.6-4-4 5.6-.8L12 3.8Z" /></svg>);
export const IconCube = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="M12 12 4 7.5M12 12l8-4.5M12 12v9" /></svg>);
export const IconChat = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M4.5 18.5 5.8 15A7.5 7.5 0 1 1 9 18.2l-4.5.3Z" /></svg>);
export const IconTelegram = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="m21 4-18 7.2 6 2 2 6 3-4 5 3.8L21 4Z" /><path d="m9 13 8.5-6" /></svg>);
export const IconWhatsApp = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M4 20l1.3-4A8 8 0 1 1 8.4 19L4 20Z" /><path d="M9 9.2c.2 2.6 2.3 4.7 4.9 5 .6 0 1.3-.6 1.3-1.1l-1.5-.8-.8.7a4 4 0 0 1-2.2-2.2l.7-.8-.8-1.5c-.5 0-1.1.6-1.1 1.2Z" /></svg>);
export const IconGift = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><rect x="4" y="9" width="16" height="11" /><path d="M3 9h18v-2.5H3V9ZM12 6.5V20M12 6.5C10 3 7 3.5 7.5 5.2 8 6.5 12 6.5 12 6.5Zm0 0c2-3.5 5-3 4.5-1.3C16 6.5 12 6.5 12 6.5Z" /></svg>);
export const IconFilter = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>);
export const IconCheck = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>);
