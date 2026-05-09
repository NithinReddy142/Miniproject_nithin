# Mini URL Shortener

A simplified URL-shortening service built with Node.js and Express. It features an in-memory database, click tracking, and a sleek, modern frontend.

## Features

- **Short Code Generation**: Generates collision-free 6-character short codes.
- **In-Memory Storage**: Simple mapping without external database dependencies.
- **Redirection**: Seamless 302 redirects to prevent browser caching.
- **Click Tracking**: Tracks total clicks for each short URL, viewable and refreshable in the UI.
- **Expiry Support**: Short codes expire after 24 hours and are handled gracefully as invalid/expired.
- **Graceful Error Handling**: Manages invalid or expired links gracefully.
- **Premium UI**: Dark mode, glassmorphism aesthetics, and smooth animations.

## Tech Stack

- **Backend**: Node.js, Express.js
- **Frontend**: Vanilla HTML, CSS, JavaScript

## How to Run

1. **Clone the repository** (if not already local):
   ```bash
   git clone <your-github-repo-url>
   cd mini-url-shortener
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   npm start
   ```

4. **Open your browser**:
   Navigate to `http://localhost:3000` to use the application.
