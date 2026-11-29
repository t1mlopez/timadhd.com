// overlay.js (debug overlay updates)

function renderOverlay() {
  const overlayBox = document.getElementById("overlay-box");
  try {
    const overlay = JSON.parse(localStorage.getItem("currentOverlay"));
    console.log("[Overlay] Current overlay from localStorage:", overlay);

    if (!overlay) {
      overlayBox.style.display = "none";
      overlayBox.innerHTML = "";
      overlayBox.className = "";
    } else {
      overlayBox.style.display = "inline-block";
      overlayBox.innerHTML = `<strong>${overlay.author}:</strong> ${overlay.text}`;
      overlayBox.className = "show";

      // Fade-in effect
      overlayBox.style.opacity = 0;
      setTimeout(() => {
        overlayBox.style.opacity = 1;
      }, 50);
    }
  } catch (e) {
    console.error("[Overlay] Failed to parse overlay from localStorage", e);
  }
}

setInterval(renderOverlay, 1000);
renderOverlay();
