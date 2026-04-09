# WebRTC WordPress Plugin

A real-time, peer-to-peer video calling plugin for WordPress, powered by WebRTC and Socket.IO. Built for platforms that need live 1-on-1 video sessions — such as mentoring, tutoring, or consulting — with integrated text chat, file sharing, and post-session feedback.

---

## Features

- **Peer-to-peer video & audio** via WebRTC (no media relay server required)
- **Room-based sessions** — users join or create rooms by ID
- **In-session text chat** with file sharing (PNG, JPG, PDF)
- **Screen sharing** support
- **Mic & camera toggle** controls
- **Session timer** displayed during the call
- **Post-call feedback** modal with star rating and comments (for non-admin users)
- **Session metadata saved to WordPress** via WP REST API (duration, rating, comments)
- **Role-based access control** — Administrators and Mentors get elevated permissions
- **Auth-protected signaling** — Socket.IO connections require a shared password

---

## Project Structure

```
webrtc-wordpress-plugin/
│
├── plugin/                     # WordPress plugin (install this on your WP site)
│   ├── webrtc.php              # Main plugin file — registers shortcode, enqueues assets, REST API
│   ├── css/
│   │   └── webrtc.css          # Styles for the video chat UI
│   └── js/
│       ├── webrtc.js           # Core WebRTC logic (peer connection, media, chat, file sharing)
│       ├── socketListeners.js  # Socket.IO event handlers
│       └── socket.io.min.js    # Bundled Socket.IO client (v4)
│
├── server/
│   └── server.js               # Node.js signaling server (deploy separately)
│
└── README.md
```

---

## How It Works

```
Browser A                  Signaling Server             Browser B
   |                      (Node.js + Socket.IO)             |
   |---- createRoom() -------->|                             |
   |                           |<------- joinRoom() ---------|
   |                           |---- updateUserList() ------>|
   |<-- newOfferAwaiting() ----|                             |
   |---- newOffer() ---------->|                             |
   |                           |---- newOfferAwaiting() ---->|
   |                           |<------- newAnswer() --------|
   |<-- answerResponse() ------|                             |
   |<====== ICE Candidates exchanged (both directions) =====>|
   |<=================== Direct P2P Connection =============>|
```

The signaling server handles room management and WebRTC offer/answer/ICE exchange. Once the peer connection is established, all media flows directly between browsers.

---

## Setup

### 1. Signaling Server

The server runs on Node.js and must be deployed on a publicly accessible host (or LAN for testing).

**Requirements:** Node.js 16+

**Install dependencies:**
```bash
cd server
npm install express socket.io uuid cors
```

**Run:**
```bash
node server.js
```

The server listens on **port 3000** by default. Update `expressServer.listen(3000)` in `server.js` to change the port.

> **Security note:** The server uses a hardcoded password (`"x"`) to authenticate socket connections. Before going to production, replace this with a proper secret loaded from an environment variable.

---

### 2. WordPress Plugin

1. Copy the `plugin/` folder into your WordPress plugins directory:
   ```
   wp-content/plugins/webrtc-chat-plugin/
   ```
2. Activate the plugin from **WP Admin → Plugins**.
3. Open `plugin/js/webrtc.js` and update the Socket.IO server URL to point to your deployed signaling server.
4. Add the shortcode to any page or post:
   ```
   [webrtc_chat]
   ```
5. Make sure your live session page is protected (the plugin redirects unauthenticated users to `/login-signup/` automatically).

---

## Configuration

| Location | Setting | Description |
|---|---|---|
| `server/server.js` | `password !== "x"` | Change `"x"` to a secret password; match it in the client |
| `server/server.js` | `expressServer.listen(3000)` | Port the signaling server runs on |
| `plugin/js/webrtc.js` | Socket.IO server URL | Point to your deployed server (e.g. `https://your-server.com`) |
| `plugin/webrtc.php` | `'live-session'` | Slug of the page protected by the login redirect |
| `plugin/webrtc.php` | `wp_redirect(site_url('/login-signup/'))` | Login page redirect URL |

---

## REST API Endpoint

The plugin registers a custom WordPress REST endpoint to store post-session data:

**`POST /wp-json/custom/v1/save-meta/`**

| Parameter | Type | Description |
|---|---|---|
| `post_id` | integer | WordPress post (booking) ID |
| `rating` | integer | Star rating (1–5) |
| `comments` | string | Written feedback |
| `duration` | string | Session duration (e.g. `"12:34"`) |

This is called automatically after the feedback modal is submitted.

---

## User Roles

| Role | Can Create Room | Can Join Room | Sees Feedback Modal |
|---|---|---|---|
| Administrator | ✅ | ✅ | ❌ |
| Mentor | ✅ | ✅ | ❌ |
| Other (Student, etc.) | ✅ | ✅ | ✅ |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla JS, HTML5 WebRTC APIs |
| Styling | Custom CSS, Bootstrap 4, Bootstrap Icons |
| Real-time | Socket.IO v4 |
| Alerts/Modals | SweetAlert2 |
| Backend (plugin) | PHP, WordPress Plugin API, WP REST API |
| Signaling server | Node.js, Express, Socket.IO |

---

## Known Limitations

- The signaling server stores rooms and offers **in memory** — restarting the server clears all active rooms.
- The Socket.IO password is a single shared secret; it is not per-user authentication.
- File transfers are base64-encoded and relayed through the signaling server (not direct P2P) — avoid sharing very large files.
- TURN server support is not configured; the connection may fail on strict NAT/firewall networks.

---

## License

This project is proprietary. All rights reserved.
