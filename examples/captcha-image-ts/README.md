# Image Captcha (TypeScript)

Text-in-image captchas (the distorted letters you type into a box) don't trigger Steel's automatic solver, because nothing on the page announces them as a captcha. `sessions.captchas.solveImage()` handles them when you tell it where to look: an XPath to the image and an XPath to the input. Steel reads the image, solves it, and types the answer into the input on the live page. This recipe runs that against [2Captcha's normal captcha demo](https://2captcha.com/demo/normal), a public page made for testing solvers. It's a demo, not a real site.

```typescript
const result = await client.sessions.captchas.solveImage(session.id, {
  imageXPath: IMAGE_XPATH,
  inputXPath: INPUT_XPATH,
  url: page.url(),
});
```

`url` is optional and defaults to the session's current page. Passing it makes the target explicit when the session has more than one tab. The response is just `{ success, message }`, and it comes back as soon as the request is queued (`"Image captcha solve request sent"`). The answer lands in the input field a few seconds later, so the script polls `inputValue()` every 2 seconds for up to 60 seconds. If nothing shows up, it prints `captchas.status()`, which lists each captcha task and whether it is `detected`, `solving`, or `solved`.

## Session setup

```typescript
const session = await client.sessions.create({ solveCaptcha: true });
```

`solveCaptcha: true` turns captcha solving on for the session. Leave `stealthConfig.autoCaptchaSolving` at its default. With it set to `false`, the `solveImage()` task is created but stays at `detected` and never gets solved.

The image has to be loaded before you ask. That's why `main` waits on both locators before calling `solveImage()`. The demo page renders client-side, and asking too early is the most common failure. Playwright's `xpath=` prefix lets you use the same XPath strings for the wait and the solve, so they can't drift apart.

## Finding the XPaths

The defaults match the demo's `<img>` with a class containing `captchaImage` and the `<input id="simple-captcha-field">`. Don't match on `alt` containing "captcha": on this page that hits the 2Captcha logo first. Demo pages change, so if the wait times out, open the session's live view, inspect the image and the input, and set `IMAGE_XPATH` and `INPUT_XPATH` in `.env`. Prefer attributes (`@id`, `@name`, `@alt`) over position. `//form//input[2]` breaks the first time someone adds a field.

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
Session 4d12cf83-ad48-80f0-af28-3a5187b7ec98
Live view: https://app.steel.dev/sessions/4d12cf83-ad48-80f0-af28-3a5187b7ec98
Captcha image is on the page
solveImage: success=true Image captcha solve request sent
Input now holds: "w9h5k"
Saved result.png after submitting
Session released
```

`result.png` shows the page after the form is submitted, so you can see whether the demo accepted the answer. On a good run it shows "Captcha is passed successfully!" under the field. Each solve counts as a captcha solve on your bill, on top of a few seconds of browser time.

## Make it yours

- **Point it at your page.** Set `CAPTCHA_URL`, `IMAGE_XPATH`, and `INPUT_XPATH`. Only solve captchas on sites you're allowed to automate.
- **Retry on a bad answer.** If the form rejects the code, click the refresh link on the image and call `solveImage()` again.
- **Check usage.** Pair with [session-cost-ts](../session-cost-ts) to see `usage.captcha.solves` per session.

## Related

[Python version](../captcha-image-py) checks the input before and after the solve. [browser-use-captcha-manual](../browser-use-captcha-manual) covers the `solve()` path for reCAPTCHA-style challenges. [playwright-ts](../playwright-ts) covers the connection basics.
