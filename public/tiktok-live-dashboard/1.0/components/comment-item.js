
export class CommentItem extends HTMLElement {
  static get observedAttributes() {
    return ["author", "text", "timestamp", "status", "overlay"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._interval = null;
  }

  connectedCallback() {
    this.startTimer();
    this.render();
  }

  disconnectedCallback() {
    clearInterval(this._interval);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue) {
      if (name === "timestamp") this.startTimer();
      this.render();
    }
  }

  getAttr(name) {
    return this.getAttribute(name) || "";
  }

  handleAction(action) {
    this.dispatchEvent(
      new CustomEvent("comment-action", {
        bubbles: true,
        composed: true,
        detail: {
          commentId: this.id,
          action,
        },
      })
    );
  }

  startTimer() {
    if (this._interval) clearInterval(this._interval);
    this._interval = setInterval(() => this.updateTimer(), 1000);
  }

  updateTimer() {
    const timestamp = parseInt(this.getAttr("timestamp"), 10);
    const age = Math.floor((Date.now() - timestamp) / 1000);
    const minutes = String(Math.floor(age / 60)).padStart(2, "0");
    const seconds = String(age % 60).padStart(2, "0");
    const timerEl = this.shadowRoot?.querySelector(".timer");
    if (timerEl) timerEl.textContent = `${minutes}:${seconds}`;
  }

  render() {
    const author = this.getAttr("author");
    const text = this.getAttr("text");
    const status = this.getAttr("status");
    const timestamp = parseInt(this.getAttr("timestamp"), 10);
    const overlay = this.getAttr("overlay") === "true";

    let bgColor = "#eee";
    if (status === "answered") bgColor = "#c8e6c9";
    else if (status === "marked") bgColor = "#ffe0b2";
    else if (overlay) bgColor = "#bbdefb";

    this.shadowRoot.innerHTML = `
      <style>
        .comment {
          display: flex;
          flex-direction: column;
          padding: 10px;
          margin: 6px 0;
          background-color: ${bgColor};
          border-radius: 5px;
          border: 1px solid #ccc;
          font-family: sans-serif;
        }
        .header {
          font-weight: bold;
          margin-bottom: 6px;
        }
        .text {
          margin-bottom: 8px;
        }
        .footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .timer {
          font-family: monospace;
          font-size: 0.9em;
        }
        .actions {
          display: flex;
          gap: 6px;
        }
        .actions button {
          font-size: 0.85em;
        }
      </style>
      <div class="comment">
        <div class="header">${author}</div>
        <div class="text">${text}</div>
        <div class="footer">
          <div class="timer">00:00</div>
          <div class="actions">
            <button onclick="this.getRootNode().host.handleAction('answered')">Answered</button>
            <button onclick="this.getRootNode().host.handleAction('marked')">Mark</button>
            <button onclick="this.getRootNode().host.handleAction('overlay')">?</button>
          </div>
        </div>
      </div>
    `;
  }
}

customElements.define("comment-item", CommentItem);
