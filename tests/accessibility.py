"""Run against localhost:3000 in isolated desktop and mobile profiles."""
import re
import shutil
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=shutil.which("chromium"), args=["--no-sandbox"])
    for width, language in [(1300, "en"), (390, "ta")]:
        page = browser.new_page(viewport={"width":1300, "height":850})
        page.set_default_timeout(4500)
        errors = []
        page.on("pageerror", lambda error: errors.append(error))
        page.goto("http://localhost:3000/#SettingsAccess")
        if language=="ta":
            page.click("[data-act=set_lang_ta]")
            page.click("[data-do=theme]")
            page.set_viewport_size({"width":width, "height":850})
        previous = None
        for size in "smlx":
            control = page.locator(f"[data-act=set_ts_{size}]")
            control.click()
            expect(control).to_have_attribute("aria-pressed","true")
            values = page.evaluate("""['.app','.page h1','.page h2','.page h3','.side .n',
              '.sizePicker button','.li p'].map(q=>parseFloat(getComputedStyle(document.querySelector(q)).fontSize))""")
            if previous:
                assert all(a>b for a,b in zip(values, previous)), (values,previous)
            previous = values
            assert page.evaluate("document.body.scrollWidth<=innerWidth+1")
        page.reload()
        expect(page.locator("[data-act=set_ts_x]")).to_have_attribute("aria-pressed","true")
        for route in ["SettingsLanguage","SetupLanguage","Main","Wallet","Activity","Ask"]:
            page.evaluate("r=>location.hash=r",route)
            page.wait_for_timeout(320)
            expect(page.locator("html")).to_have_attribute("data-size","x")
            if route=="Ask":
                page.fill("#askbox","hello")
                page.press("#askbox","Enter")
                expect(page.locator(".thread .terms").first).to_be_visible()
            assert not re.search(r"voice|read aloud|spoken answers|குரல்|படித்துக் காட்டு",page.locator("body").inner_text(), re.I)
            assert not page.locator('[data-do^="read:"],[data-act="t_ra"],[data-act="t_cp"],[data-act="t_aloud"]').count()
            assert page.evaluate("document.body.scrollWidth<=innerWidth+1"),route
        assert not errors,errors
        print("Passed", width, language,flush=True)
        page.close()
    browser.close()
