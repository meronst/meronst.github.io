// Jumping to the contact section must not hide its heading under the fixed header (MT-38).
import { expect, test } from "@playwright/test";

for (const path of ["/", "/lectures.html", "/tours.html"]) {
  test(`${path}: the contact heading is below the header after jumping to it`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      document.getElementById("contact").scrollIntoView({ behavior: "instant" });
    });
    await expect
      .poll(async () => {
        const header = await page.locator(".site-header").boundingBox();
        const label = await page.locator("#contact .label").first().boundingBox();
        return label.y - (header.y + header.height);
      })
      .toBeGreaterThanOrEqual(0);
  });
}
