const out = document.getElementById("out"), cam = document.getElementById("cam");
let stream = null;
async function check(blob) {
  out.textContent = "Checking…";
  const fd = new FormData(); fd.append("image", blob, "photo.jpg");
  try {
    const r = await fetch("/api/liveness", { method: "POST", body: fd });
    const j = await r.json();
    out.textContent = r.ok ? (j.decision === "live" ? "Live person" : "Spoof suspected") + " (score " + Number(j.score).toFixed(2) + ")" : j.message || j.error || "Error " + r.status;
  } catch (e) { out.textContent = "Network error"; }
}
document.getElementById("file").addEventListener("change", e => { if (e.target.files[0]) check(e.target.files[0]); });
document.getElementById("start").addEventListener("click", async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
    cam.srcObject = stream; cam.hidden = false;
    document.getElementById("snap").hidden = false; document.getElementById("start").hidden = true;
  } catch (e) { out.textContent = "Camera not available. Upload a photo instead."; }
});
document.getElementById("snap").addEventListener("click", () => {
  const c = document.createElement("canvas"); c.width = cam.videoWidth; c.height = cam.videoHeight;
  c.getContext("2d").drawImage(cam, 0, 0);
  c.toBlob(b => check(b), "image/jpeg", 0.92);
});
