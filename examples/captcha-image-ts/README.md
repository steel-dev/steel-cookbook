# Image Captcha (TypeScript)

Text-in-image captchas (the distorted letters you type into a box) don't trigger Steel's automatic solver, because nothing on the page announces them as a captcha. `sessions.captchas.solveImage()` handles them when you tell it where to look: an XPath to the image and an XPath to the input. Steel reads the image, solves it, and types the answer into the input on the live page. This recipe runs that against [2Captcha's normal captcha demo](https://2captcha.com/demo/normal), a public page made for testing solvers. It's a demo, not a real site.

```typescript
const result = await client.sessions.captchas.solveImage(session.id, {
  imageXPath: IMAGE_XPATH,
  inputXPath: INPUT_XPATH,
  url: page.url(),
});
```

`url` is optional and defaults to the session's current page. Passing it makes the target explicit when the session has more than one tab. The response is just `{ success, message }`. The answer itself lands in the input field, not in the response, so the script reads it back with `inputValue()`.

## Session setup

```typescript
const session = await client.sessions.create({
  solveCaptcha: true,
  stealthConfig: { autoCaptchaSolving: false },
});
```

`solveCaptcha: true` turns captcha solving on for the session. `autoCaptchaSolving: false` stops Steel from solving on its own, so solving only happens when you call a solve method. That gives you control over when the solve runs, which matters here: the image has to be loaded before you ask.

That's why `main` waits on both locators before calling `solveImage()`. The demo page renders client-side, and asking too early is the most common failure. Playwright's `xpath=` prefix lets you use the same XPath strings for the wait and the solve, so they can't drift apart.

## Finding the XPaths

The defaults match an `<img>` whose `alt` contains "captcha" and the first text input in a form. Demo pages change, so if the wait times out, open the session's live view, inspect the image and the input, and set `IMAGE_XPATH` and `INPUT_XPATH` in `.env`. Prefer attributes (`@id`, `@name`, `@alt`) over position. `//form//input[2]` breaks the first time someone adds a field.

## Run it

```bash
cd examples/captcha-image-ts
cp .env.example .env          # set STEEL_API_KEY
npm install
npm start
```

Get a key at [app.steel.dev/settings/api-keys](https://app.steel.dev/settings/api-keys).

Your output varies. Structure looks like this:

```text
Steel image captcha (TypeScript)
============================================================
Session 2e9c...5a
Live view: https://app.steel.dev/sessions/2e9c...5a
Captcha image is on the page
solveImage: success=true
Input now holds: "W9H5K"
Saved result.png after submitting
Session released
```

`result.png` shows the page after the form is submitted, so you can see whether the demo accepted the answer. Each solve counts as a captcha solve on your bill, on top of a few seconds of browser time.

## Make it yours

- **Point it at your page.** Set `CAPTCHA_URL`, `IMAGE_XPATH`, and `INPUT_XPATH`. Only solve captchas on sites you're allowed to automate.
- **Retry on a bad answer.** If the form rejects the code, click the refresh link on the image and call `solveImage()` again.
- **Check usage.** Pair with [session-cost-ts](../session-cost-ts) to see `usage.captcha.solves` per session.

## Related

[Python version](../captcha-image-py) checks the input before and after the solve. [browser-use-captcha-manual](../browser-use-captcha-manual) covers the `solve()` path for reCAPTCHA-style challenges. [playwright-ts](../playwright-ts) covers the connection basics.
