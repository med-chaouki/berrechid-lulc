"""Capture README screenshots and exercise the static site.

Requires Playwright and its Chromium browser. Start the local server first.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "screenshots"
OUT.mkdir(parents=True, exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto("http://127.0.0.1:8000/?view=P1", wait_until="networkidle")
    page.locator(".leaflet-image-layer").evaluate("(image) => image.decode()")
    page.locator("#panel table").wait_for()
    page.screenshot(path=str(OUT / "map-p1.png"))
    for view in ["P2", "P3", "P1_P2", "P2_P3", "P1_P3"]:
        page.select_option("#view", view)
        page.locator(".leaflet-image-layer").evaluate("(image) => image.decode()")
        page.locator("#panel table").wait_for()
    page.select_option("#view", "P2_P3")
    page.get_by_role("button", name="Français").click()
    page.locator(".leaflet-image-layer").evaluate("(image) => image.decode()")
    page.screenshot(path=str(OUT / "change-fr.png"))
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(300)
    page.screenshot(path=str(OUT / "mobile-fr.png"), full_page=True)
    assert page.locator("body").evaluate("(body) => body.scrollWidth <= innerWidth"), "Horizontal overflow"
    assert not errors, errors
    browser.close()
print("Screenshots captured; all six views and French mobile layout checked.")
