# Take over a Steel browser from a phone

This small server starts a fullscreen Mobile Mode Steel session, gives a phone a raw WebRTC video stream, and routes its touch and keyboard actions through a server-side CDP connection. The new `POST /v1/sessions/{id}/live-stream` endpoint provides short-lived WHEP credentials to the page. The API key never leaves the server.

`server.ts` creates the Mobile Mode session with `fullscreen: true`, attaches Playwright over CDP, enables touch emulation in `attachInputTarget`, and releases the session when the process exits. The `GET /stream` block calls the unreleased endpoint with `fetch`; replace it with `client.sessions.liveStream(session.id)` when that SDK method ships. `index.html` negotiates WHEP, renders the video, and sends normalized touch points, text, and keys to the server WebSocket.

## Run it

```bash
cd examples/mobile-live-view-ts
cp .env.example .env          # set STEEL_API_KEY
npm install
npm start
```

Open the printed local URL on a computer, or make the development server reachable from your phone over HTTPS or the same LAN. A tunnel such as [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) or [ngrok](https://ngrok.com/) is useful outside your LAN. `getUserMedia` is not used, but mobile browsers can restrict features on insecure origins.

The page-only stream for fullscreen Mobile Mode is new and may not have reached production yet. Until it has, set `STEEL_API_URL` to a staging API URL; `server.ts` uses it for the SDK and the live-stream request.

## Coordinate mapping

The `normalizedTouches` block maps each finger into `0..1` coordinates relative to the video frame, not the whole `<video>` box. It computes the rectangle actually drawn by `object-fit: contain`, so taps in letterboxing do not shift the target. `dispatchInput` reads `Page.getLayoutMetrics` for the current CSS viewport and scales those normalized coordinates immediately before `Input.dispatchTouchEvent`.

This works because the session is fullscreen: in Mobile Mode, `fullscreen: true` crops Chrome's UI out of the stream, so the video frame is exactly the page viewport (it can be one pixel shorter, because video dimensions are even). Without `fullscreen`, the stream is the whole 508 × 1074 browser window, and the page starts 5 pixels from the left and 88 from the top. Taps would then land offset unless you subtract that rectangle first. Device pixel ratio doesn't affect the mapping.

## Video behavior

The stream is H.264 Constrained Baseline, chosen for broad browser support including iOS Safari and Android Chrome. It has no adaptive bitrate or simulcast. Plan for roughly 5 Mbps downstream for smooth playback. On a weak connection, playback freezes or delays rather than becoming blurrier.

The WHEP client retries while the stream starts, since WHEP returns 404 for the first few seconds, and reconnects with a fresh `/stream` token if the peer fails or no video frame arrives for about 8 seconds. It deletes the WHEP resource during teardown. The explicit Keyboard button focuses the visible text input only when requested, which avoids raising a phone keyboard on every tap. Paste into that field when clipboard permission is unavailable.

## Make it yours

- Change the target URL in the `start` block of `server.ts`.
- Replace the local server with your authenticated application server. Keep `GET /stream` and the input WebSocket behind your own access controls.
- Follow the active tab in `attachInputTarget` if your automation opens pages in ways other than Playwright's `page` event.

## Related

[Mobile Mode with Claude Computer Use](../claude-computer-use-mobile) · [Playwright docs](https://playwright.dev)
