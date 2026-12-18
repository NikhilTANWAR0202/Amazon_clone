# Public HR Showcase Static Site

This folder is a clean, standalone static website designed to share with HR and recruiters alongside your live **Amazon Clone** Render deployment. It contains **no secrets, no passwords, and no internal study notes**.

## How to Add Your Live Links

Open `showcase/app.js` and edit the `CONFIG` block at the top:

```js
const CONFIG = {
  authorName: "Nikhil Tanwar",
  liveAppUrl: "https://your-app-name.onrender.com",
  adminLoginUrl: "", // auto-uses liveAppUrl + "/admin/login"
  githubUrl: "https://github.com/NikhilTANWAR0202/Amazon_clone",
  videoUrl: "",      // paste your unlisted YouTube / Loom / Google Drive link
  localVideoFile: "",
  contactEmail: "",
  linkedinUrl: ""
};
```

Commit and push — Render automatically rebuilds this static site in seconds (`staticPublishPath: ./showcase` in `render.yaml`).
