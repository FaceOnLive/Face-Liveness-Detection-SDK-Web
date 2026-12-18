<p align="center">
  <a href="https://faceonlive.com/?utm_source=github&utm_medium=readme&utm_campaign=Face-Liveness-Detection-SDK-Web"><img src="https://raw.githubusercontent.com/FaceOnLive/.github/main/profile/assets/faceonlive-banner.svg" alt="FaceOnLive" width="288" height="100"></a>
</p>

<p align="center">
  <a href="https://solutions.faceonlive.si/docs?utm_source=github&utm_medium=readme&utm_campaign=Face-Liveness-Detection-SDK-Web#fl-linux"><b>Read the docs</b></a> ·
  <a href="https://huggingface.co/FaceOnLive"><b>Try live demos</b></a> ·
  <a href="https://solutions.faceonlive.si/?utm_source=github&utm_medium=readme&utm_campaign=Face-Liveness-Detection-SDK-Web"><b>Get a trial</b></a> ·
  <a href="https://faceonlive.com/contacts/?utm_source=github&utm_medium=readme&utm_campaign=Face-Liveness-Detection-SDK-Web"><b>Talk to us</b></a>
</p>

# Face liveness detection for the web: browser camera demo (open source)

A minimal **face liveness detection web demo**: a page that captures a selfie from the browser camera (or takes an uploaded photo) and a small Node server that checks it with the FaceOnLive liveness engine. The server keeps your API key private; the browser never sees it.

This is a web integration sample, not a client-side SDK: the liveness check runs on your server through the FaceOnLive Identity Hub.

## Run it

You need a running Identity Hub and an API key (see [below](#get-the-faceonlive-identity-hub)), and Node 18 or newer. No npm install is needed: there are no dependencies.

```bash
git clone https://github.com/FaceOnLive/Face-Liveness-Detection-SDK-Web
cd Face-Liveness-Detection-SDK-Web
export FACEONLIVE_URL=http://127.0.0.1:8090 FACEONLIVE_API_KEY=your-key
node server.js            # http://127.0.0.1:3000
```

Open the page, click **Use camera** or upload a photo. The result is `Live person` or `Spoof suspected` with a score.

The camera needs a secure origin: `localhost` works, anywhere else serve it over HTTPS (put it behind your reverse proxy).

## Use the same pattern in your app

The browser sends the photo to **your** endpoint; your server forwards it to the hub and returns only what the page needs:

```js
const fd = new FormData(); fd.append("image", blob, "photo.jpg");
const r = await fetch("/api/liveness", { method: "POST", body: fd });   // { decision: "live" | "spoof", score }
```

See [`server.js`](server.js) for the whole proxy (about 40 lines, 8 MB limit, errors mapped to clean responses).

## Before you go live

A single-photo check is a screening step. For high-risk flows combine it with face matching and document checks (see the [eKYC reference app](https://github.com/FaceOnLive/ekyc-reference-app)), add rate limiting and sign-in to the proxy, and handle biometric consent and retention.

## Tests

```bash
node --test test/       # 4 tests with a fake hub: proxying, key privacy, error mapping, static files
```

The page was also exercised in a real browser against a live hub, with both an uploaded photo and a (synthetic) camera feed.

## FAQ

**How do I add face liveness detection to a website?**
Capture a frame with `getUserMedia`, post it to your own server, and have the server call the liveness API. This repo shows exactly that.

**Does the API key end up in the browser?**
No. Only your server holds it; the test suite checks that it never appears in a response.

**Does it stop a photo held up to the camera?**
That is what the liveness check is for: it scores whether the image shows a live face or a print or screen replay. Test it with your own attack samples before relying on it.

**Can I run this without the cloud?**
Yes, with the Identity Hub on your own servers.

## Related repositories

| Need | Repository |
|---|---|
| Face liveness / anti-spoofing | [Face-Liveness-Detection-SDK-Linux](https://github.com/FaceOnLive/Face-Liveness-Detection-SDK-Linux) |
| Deepfake detection | [DeepFake-Detection-SDK-Linux](https://github.com/FaceOnLive/DeepFake-Detection-SDK-Linux) |
| ID document liveness and forensics | [ID-Document-Liveness-Detection-SDK-Linux](https://github.com/FaceOnLive/ID-Document-Liveness-Detection-SDK-Linux) |
| Evaluate liveness (APCER/BPCER) | [liveness-eval-toolkit](https://github.com/FaceOnLive/liveness-eval-toolkit) |
| Node client | [faceonlive-node](https://github.com/FaceOnLive/faceonlive-node) |
| eKYC reference app | [ekyc-reference-app](https://github.com/FaceOnLive/ekyc-reference-app) |

## Get the FaceOnLive Identity Hub

This project talks to the FaceOnLive Identity Hub REST API (`/api/v1`), which ships with every FaceOnLive solution: face match, liveness, ID document reading and verification, and face search, running on your own servers.

- [Request a trial](https://solutions.faceonlive.si/?utm_source=github&utm_medium=readme&utm_campaign=Face-Liveness-Detection-SDK-Web): describe what you are building and get a licensed solution to test.
- Prefer not to host anything? See the [hosted API option](https://solutions.faceonlive.si/hosted-api?utm_source=github&utm_medium=readme&utm_campaign=Face-Liveness-Detection-SDK-Web).
- [Talk to us](https://faceonlive.com/contacts/?utm_source=github&utm_medium=readme&utm_campaign=Face-Liveness-Detection-SDK-Web) about licensing and volume.
