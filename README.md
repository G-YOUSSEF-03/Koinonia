# Arabic Real-time Chat

A lightweight multi-room chat app built with **Node.js** and **Socket.IO**. Messages reach everyone in the room instantly over WebSockets, and the interface is fully Arabic (right-to-left).

## Features

- Multiple rooms: General, Tech & Programming, Games, Free Talk
- Live count of connected users per room
- Online users list for the current room
- "Someone is typing..." indicator
- Last 50 messages shown to anyone joining a room
- System notices when users join or leave
- Responsive layout (desktop and mobile) with automatic dark mode
- Basic protection:
  - Unique usernames (2–20 characters)
  - Messages limited to 500 characters
  - Rate limit of 5 messages per 3 seconds
  - Messages rendered as plain text (no HTML injection)

## Tech stack

| Part | Technology |
|------|------------|
| Server | Node.js, Express |
| Real-time | Socket.IO (WebSockets) |
| Frontend | HTML, CSS, vanilla JavaScript |
| Font | IBM Plex Sans Arabic (Google Fonts) |

## Getting started

Requires [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm start
```

Open `http://localhost:3000` in two browser windows, pick different names, and start chatting.

To try it from your phone, connect both devices to the same Wi-Fi and open `http://<your-computer-ip>:3000`.

To use another port:

```bash
PORT=8080 npm start
```

## Project structure

```
chat-app/
├── server.js        # Express + Socket.IO server (rooms, users, history)
├── package.json
└── public/
    └── index.html   # Complete client: UI, styles and logic
```

## How it works

1. The user enters a name and the server checks that it is not already taken.
2. The browser keeps a WebSocket connection open to the server.
3. When a message is sent, the server stores it and broadcasts it to everyone in that room.
4. When switching rooms, the user leaves the old room, joins the new one, and receives its recent history.

### Socket events

| Event | Direction | Purpose |
|-------|-----------|---------|
| `join` | client → server | Enter with a username (acknowledged with rooms, history, users) |
| `switchRoom` | client → server | Move to another room |
| `message` | both | Send a message / receive a message |
| `typing` | both | Typing indicator |
| `users` | server → client | Updated user list for the room |
| `roomCounts` | server → client | Connected users per room |
| `notice` | server → client | Warnings such as rate limiting |

## Limitations

- Messages are stored **in memory** and are lost when the server restarts.
- There are no accounts or passwords; names are only reserved while connected.

## Ideas for next steps

- Persist messages with SQLite or MongoDB
- Accounts and login (JWT)
- Private messages
- Image and file sharing
- Read receipts and notifications
- Deploy on Render, Railway or Fly.io

## License

MIT
