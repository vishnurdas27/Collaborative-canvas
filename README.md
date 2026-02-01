# Collaborative Canvas 🎨

A real-time collaborative drawing application where multiple users can draw together on a shared canvas. Built with React, Socket.IO, and Node.js.

## Features

- **Real-time drawing**: See other users' drawings instantly
- **Multi-user support**: Multiple users can draw simultaneously
- **Cursor tracking**: See where other users are pointing
- **Undo/Redo**: Full undo and redo functionality
- **Brush and eraser tools**: Switch between drawing and erasing
- **Color and size controls**: Customize your brush
- **Responsive design**: Works on desktop and mobile

## Tech Stack

- **Frontend**: React 18, Vite, Socket.IO Client
- **Backend**: Node.js, Express, Socket.IO
- **Styling**: CSS with glassmorphism effects

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd collaborative-canvas
   ```

2. **Install dependencies for both client and server**
   ```bash
   # Install server dependencies
   cd server
   npm install

   # Install client dependencies
   cd ../client
   npm install
   ```

3. **Start the application**
   ```bash
   # Terminal 1: Start the server
   cd server
   npm start

   # Terminal 2: Start the client
   cd ../client
   npm run dev
   ```

4. **Open your browser**
   - Client will be running on `http://localhost:5173`
   - Server runs on `http://localhost:3001`

## Testing with Multiple Users

To test the collaborative features:

1. **Open multiple browser tabs/windows** to `http://localhost:5173`

2. **Join with different names** in each tab

3. **Start drawing** - you'll see:
   - Real-time drawing synchronization
   - Other users' cursors moving
   - User list showing who's online
   - Undo/redo affecting all users

4. **Test scenarios**:
   - Draw simultaneously in different areas
   - Use different colors and brush sizes
   - Try undo/redo while others are drawing
   - Clear canvas and see it update everywhere
   - Switch between brush and eraser

## Project Structure

```
collaborative-canvas/
├── client/                 # React frontend
│   ├── public/            # Static assets
│   ├── src/
│   │   ├── App.jsx        # Main React component
│   │   ├── canvas.js      # Drawing utilities
│   │   ├── websocket.js   # Socket connection
│   │   └── ...
│   └── package.json
├── server/                 # Node.js backend
│   ├── server.js          # Main server file
│   ├── rooms.js           # User management
│   ├── state-manager.js   # Drawing history
│   └── package.json
└── README.md
```

## Known Issues & Limitations

- **Drawing precision**: Canvas coordinates may need adjustment for very high DPI displays
- **Performance**: Large drawing histories may impact performance with many users
- **Mobile touch**: Touch events could be improved for better mobile experience
- **Browser compatibility**: Tested primarily on modern browsers (Chrome, Firefox, Safari)
- **Connection handling**: Brief disconnections may cause temporary drawing interruptions
- **History size**: No automatic cleanup of very old drawing data

## Development

### Available Scripts

**Client:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

**Server:**
- `npm start` - Start the server

### Environment Variables

The server uses these environment variables:
- `PORT` - Server port (default: 3001)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test with multiple users
5. Submit a pull request

## Time Spent

This project took approximately **X hours** to complete, including:
- Planning and design: X hours
- Frontend development: X hours
- Backend development: X hours
- Real-time features: X hours
- Testing and debugging: X hours
- Documentation: X hours

*Note: Replace X with actual time spent when known*