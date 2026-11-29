import { AppState } from "../services/AppState.js";
import "./comment-item.js";

class AppRoot extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.render();

    const isDebug = window.location.search.includes("debug=true");
    if (isDebug) {
      setInterval(() => {
        const id = "cmt_" + Math.floor(Math.random() * 10000);
        AppState.addComment({
          id,
          author: "debugUser" + Math.floor(Math.random() * 100),
          text: "This is a test comment " + id,
          timestamp: Date.now(),
        });
        this.render();
      }, 3000);
    }

    this.shadowRoot.addEventListener("comment-action", (e) => {
      const { commentId, action } = e.detail;
      if (action === "answered") AppState.markAsAnswered(commentId);
      if (action === "marked") AppState.markAsMarked(commentId);
      if (action === "overlay") AppState.setOverlay(commentId);
      localStorage.setItem("currentOverlay", JSON.stringify(AppState.getOverlay()));
      this.render();
    });
  }

  render() {
    const comments = AppState.getComments();
    let container = this.shadowRoot.querySelector("#comment-list");

    if (!container) {
      this.shadowRoot.innerHTML = `
        <div>
          <h1>TikTok Live Dashboard</h1>
          <div id="comment-list"></div>
        </div>
      `;
      container = this.shadowRoot.querySelector("#comment-list");
    }

    comments.forEach((c) => {
      let el = container.querySelector(`comment-item[id='${c.id}']`);
      if (!el) {
        el = document.createElement("comment-item");
        el.setAttribute("id", c.id);
        container.appendChild(el);
      }

      el.setAttribute("author", c.author);
      el.setAttribute("text", c.text);
      el.setAttribute("timestamp", c.timestamp);
      el.setAttribute("status", c.status);
      el.setAttribute("overlay", (AppState.overlay && AppState.overlay.id === c.id) ? "true" : "false");
    });
  }
}
// Add this below: customElements.define("app-root", AppRoot);
const isDebug = window.location.search.includes("debug=true");

// Only connect to TikFinity WebSocket if NOT in debug mode
if (!isDebug) {
  const socket = new WebSocket("ws://localhost:21213"); // ← change port if needed

  socket.onopen = () => {
    console.log("[TikFinity] Connected to WebSocket");
  };

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.event === "chat" && data.data) {
        const msg = data.data;
        const id = msg.commentId || ("cmt_" + Math.floor(Math.random() * 10000));
        AppState.addComment({
          id,
          author: msg.nickname || msg.uniqueId || "Unknown",
          text: msg.comment,
          timestamp: Date.now(),
          profilePictureUrl: msg.profilePictureUrl || ""
        });
        document.querySelector("app-root").render();
      }
    } catch (err) {
      console.error("[TikFinity] Failed to parse message:", event.data, err);
    }
  };

  socket.onclose = () => {
    console.warn("[TikFinity] WebSocket connection closed");
  };
}

customElements.define("app-root", AppRoot);
