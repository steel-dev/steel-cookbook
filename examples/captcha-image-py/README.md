# Image Captcha (Python)

`client.sessions.captchas.solve_image()` solves the old-school captcha: a picture of warped characters and a text box. You give it two XPaths, one for the `<img>` and one for the `<input>`, and Steel fills the input on the live page with its answer. The script drives a session to [2Captcha's normal captcha demo](https://2captcha.com/demo/normal) with Playwright and solves it. That page exists for testing captcha solvers; treat it as a demo.

The interesting part of `main` is short:

```python
before = field.input_value()
result = client.sessions.captchas.solve_image(
    session.id,
    image_x_path=IMAGE_XPATH,
    input_x_path=INPUT_XPATH,
    url=page.url,
)
after = before
for _ in range(30):
    page.wait_for_timeout(2000)
    after = field.input_value()
    if after != before:
        break
```

Note the parameter names: `image_x_path` and `input_x_path`, with the extra underscore. The result only carries `success` and an optional `message`, and it returns as soon as the request is queued. The answer arrives a few seconds later, so the script polls the field every 2 seconds for up to 60 seconds. Comparing `before` and `after` is the real check. `success=True` with an unchanged field means the XPaths pointed somewhere unexpected, and the script says so.

## Why the session flags

```python
session = client.sessions.create(solve_captcha=True)
```

`solve_captcha=True` enables solving for the session. Leave `auto_captcha_solving` at its default. With it set to `False`, the solve task is created but stays at `detected` and the field never fills. The image still loads late on most pages, so you want to solve after it appears, not before.

The script waits for both elements with Playwright locators built from the same XPath strings (`page.locator(f"xpath={IMAGE_XPATH}")`). If the page changes, both the wait and the solve fail together, which is easier to debug than a solve that runs against nothing.

## When the XPaths miss

The defaults target the demo's `<img>` with a class containing `captchaImage` and `<input id="simple-captcha-field">`. Matching `alt` containing "captcha" picks the 2Captcha logo instead. If `image.wait_for()` times out, the defaults no longer match the demo page. Open the live viewer URL the script prints, inspect the image and the input, and set `IMAGE_XPATH` and `INPUT_XPATH` in `.env`. You can test an XPath in Chrome DevTools with `$x("//img[...]")` before running again.

## Run it

```bash
cd examples/captcha-image-py
cp .env.example .env          # set STEEL_API_KEY
uv run main.py
```

Grab a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys).

Your output varies. Structure looks like this:

```text
Steel image captcha (Python)
============================================================
Session 4d12cf6a-4f80-80e2-83d8-5083fda399f9
Watch it: https://app.steel.dev/sessions/4d12cf6a-4f80-80e2-83d8-5083fda399f9
Solver says success=True
Field before: ''  after: 'w9h5k'
Released
```

A run takes about 15 seconds. You pay for one captcha solve plus the browser time.

## Make it yours

- **Use your own form.** Change `CAPTCHA_URL` and the two XPaths. Only automate sites you have permission to.
- **Submit and verify.** After the solve, click the form's submit button and check the page for a success message.
- **Loop on failure.** If the site rejects the answer, reload the image and call `solve_image()` again, up to a fixed limit.

## Related

[TypeScript version](../captcha-image-ts) submits the form and saves a screenshot of the result. [browser-use-captcha-manual](../browser-use-captcha-manual) uses `solve()` for reCAPTCHA-style challenges. [session-cost-py](../session-cost-py) shows captcha solves in the cost breakdown.
