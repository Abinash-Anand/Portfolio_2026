import { chromium } from "@playwright/test";
const b = await chromium.launch();
const shot = async (route, w, h, out, fn) => { const p = await b.newPage({viewport:{width:w,height:h}}); await p.goto("http://localhost:8460"+route); await p.waitForTimeout(900); if (fn) await fn(p); await p.screenshot({path:out}); await p.close(); };
const S = process.argv[2];
await shot("/projects",1440,900,S+"/f1-projects-desktop.png");
await shot("/about",390,844,S+"/f1-about-phone.png");
await shot("/about",390,844,S+"/f1-about-phone-menu.png", async p => { await p.click(".nav-menu-toggle"); await p.waitForTimeout(300); });
await b.close();
