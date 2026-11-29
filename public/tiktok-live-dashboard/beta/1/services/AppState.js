
const AppState = {
  comments: [],
  overlay: null,

  addComment(comment) {
    if (!this.comments.find((c) => c.id === comment.id)) {
      this.comments.push(comment);
      console.log("New comment added:", comment);
    }
  },

  markAsAnswered(id) {
    const comment = this.comments.find((c) => c.id === id);
    if (comment) comment.status = "answered";
    if (this.overlay && this.overlay.id === id) this.overlay = null;
    localStorage.setItem("currentOverlay", JSON.stringify(this.overlay));
    console.log("[AppState] Overlay cleared for comment", id);
  },

  markAsMarked(id) {
    const comment = this.comments.find((c) => c.id === id);
    if (comment) comment.status = "marked";
  },

  setOverlay(id) {
    const comment = this.comments.find((c) => c.id === id);
    if (comment) {
      this.overlay = comment;
      localStorage.setItem("currentOverlay", JSON.stringify(this.overlay));
      console.log("[AppState] Overlay set to comment", id);
    }
  },

  getComments() {
    return this.comments;
  },

  getOverlay() {
    return this.overlay;
  }
};

// DEBUG MODE – inject fake comments every few seconds
if (window.location.search.includes("debug=true")) {
  setInterval(() => {
    const id = "debug_" + Math.floor(Math.random() * 10000);
    const userNum = Math.floor(Math.random() * 100);
    AppState.addComment({
      id,
      author: "debugUser" + userNum,
      text: "This is a fake comment for debug mode",
      timestamp: Date.now(),
      status: "unanswered",
      profilePictureUrl: `https://api.dicebear.com/7.x/thumbs/svg?seed=debug${userNum}`
    });
  }, 3000);
}

export { AppState };
