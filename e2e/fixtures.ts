import { test as base, type Browser, type Page } from "@playwright/test";

function randomClientIp(): string {
  const octet = () => 1 + Math.floor(Math.random() * 254);
  return `10.${octet()}.${octet()}.${octet()}`;
}

/**
 * Sign-up and sign-in are rate limited per client address. Each test browser presents its own,
 * so the suite exercises the limiter's normal path instead of tripping it.
 */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-forwarded-for": randomClientIp() });
  },
});

/** A second, separate visitor: own cookies and own client address. */
export async function openSecondBrowser(browser: Browser): Promise<Page> {
  const context = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": randomClientIp() },
    timezoneId: "Asia/Kolkata",
  });
  return context.newPage();
}

export { expect } from "@playwright/test";
