# Architecture Documentation

## Data Flow Diagram

Here's how drawing data flows through our collaborative canvas app - it's like a digital game of telephone, but everyone gets the message at the same time!

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   User A    │     │   Server    │     │   User B    │
│             │     │             │────►│             │
│ Mouse Event ├────►│             │     │             │
│             │     │             │     │             │
└─────────────┘     │             │     └─────────────┘
                    │             │
                    │ 1. Receive  │
                    │    draw     │
                    │   event     │
                    │             │
                    │ 2. Store in │
                    │   history   │
                    │             │
                    │ 3. Broadcast│
                    │   to all    │
                    │   users     │
                    │             │
┌─────────────┐     │             │     ┌─────────────┐
│   User C    │◄────┤             │     │   User D    │
│             │     │             │────►│             │
│ Draw Update │     └─────────────┘     │ Draw Update │
│             │                         │             │
└─────────────┘                         └─────────────┘
```

When you draw something, here's what happens behind the scenes:
1. Your mouse movements get converted into drawing data
2. That data shoots over to our server via WebSocket
3. The server saves it and immediately tells everyone else
4. All other users see your drawing appear on their screens instantly


## WebSocket Protocol

Our app chats with the server using WebSocket messages - think of it as sending little notes back and forth. Here's what those notes look like:

### Messages You Send (Client → Server)

**Joining the fun:**
```javascript
socket.emit('join', "YourName");  // Tell everyone you're here!
```

**When you draw:**
```javascript
socket.emit('draw', {
  prevPoint: { x: 100, y: 200 },     // Where you started
  currentPoint: { x: 110, y: 205 }, // Where you are now
  color: "#ff0000",                  // Your chosen color
  width: 5,                          // Brush thickness
  isEraser: false,                   // Are you erasing?
  strokeId: "abc123"                 // Unique stroke ID
});
```

**Moving your cursor:**
```javascript
socket.emit('cursor-move', { x: 150, y: 250 });  // Show others where you are
```

**Clearing everything:**
```javascript
socket.emit('clear');  // Wipe the slate clean
```

**Oops, undo that:**
```javascript
socket.emit('undo');   // Take back the last thing
socket.emit('redo');   // Actually, bring it back
```

### Messages You Receive (Server → Client)

**Welcome! Here's what you've missed:**
```javascript
socket.emit('history', [/* array of all previous drawings */]);
```

**Someone just drew:**
```javascript
socket.emit('draw', {
  prevPoint: { x: 100, y: 200 },
  currentPoint: { x: 110, y: 205 },
  color: "#ff0000",
  width: 5,
  isEraser: false
});
```

**Canvas got cleared:**
```javascript
socket.emit('clear');
```

**Someone undid/redid - here's the new picture:**
```javascript
socket.emit('redraw-canvas', [/* complete new drawing history */]);
```

**User cursor updates:**
```javascript
socket.emit('cursor-update', {
  userId: "socket123",
  name: "Alice",
  pos: { x: 150, y: 250 }
});

socket.emit('cursor-remove', {
  userId: "socket123"  // Alice left the room
});
```

## Undo / Redo Strategy

Our undo/redo system is pretty clever - it works across ALL users at once, so everyone's canvas stays perfectly in sync. Here's how it pulls off this magic:

### The Brain Behind It
We don't just undo tiny line segments (that would be annoying!). Instead, we think in terms of complete "strokes" - like when you draw one continuous line from start to finish.

### How It Actually Works
- Every time you start drawing (mouse down), we give that stroke a unique ID
- As you move your mouse, each little segment gets tagged with that same ID
- When someone hits undo, we find the most recent stroke and remove ALL its segments
- That undone stroke gets saved in a "redo stack" just in case

### The Step-by-Step
1. **Undo Time**: Grab the last stroke ID, remove all segments with that ID, save them for redo
2. **Redo Time**: Take the last saved stroke and add all its segments back
3. **Everyone Sees It**: Server broadcasts the updated drawing history to ALL connected users

This way, if Alice draws a circle and Bob draws a square, undoing will remove whichever was drawn last - the whole thing, not just part of it. Much more intuitive!

## Performance Decisions

We made some smart choices to keep things running smoothly, even with multiple people drawing at once. Here's why we did certain things:

### Smart Drawing Strategy
Instead of sending every tiny mouse movement (which would flood the network), we group movements into "strokes." One stroke = one smooth line from mouse-down to mouse-up. This cuts down on network chatter dramatically.

### Broadcasting Just Right
When you draw something, we use `socket.broadcast.emit()` instead of sending it to everyone including yourself. This prevents that awkward "echo" where you'd see your own drawing twice, and saves a bit of bandwidth.

### Coordinate Magic
Different screens and zoom levels can mess with drawing coordinates. We convert your screen clicks into "canvas coordinates" on the client side, so everyone sees drawings in the right place regardless of their screen size.

### Memory Management
We don't want the server to run out of memory during long drawing sessions! Every minute, we automatically trim old drawing history to keep things lean.

### The Trade-offs We Made
- **Real-time vs. Performance**: We chose instant updates over batching messages. It uses more network but feels way more responsive.
- **Memory vs. Features**: We keep the full drawing history for undo/redo, which uses more RAM but gives users that satisfying control.

## Conflict Handling

What happens when multiple people try to draw at the exact same moment? Our system handles this gracefully so everyone stays in sync.

### The Central Brain Approach
Everything goes through the server - it's the single source of truth. No more "my canvas looks different from yours!" problems.

### Simultaneous Drawing Solution
- All drawing actions hit the server first
- Server broadcasts immediately to everyone else
- Everyone sees changes in the same order
- No more conflicts or out-of-sync canvases

### Handling Network Hiccups
Sometimes the internet acts up. Here's how we keep things working:
- **Local Drawing**: You see your own drawing instantly (no waiting for server)
- **Server Confirmation**: Server tells everyone else, keeping everyone in sync
- **Reconnection**: If you disconnect and come back, you get the current complete drawing

### What We Handle Well
- Multiple people drawing simultaneously
- Network delays (your drawing shows up locally first)
- Someone disconnecting mid-drawing
- Undo/redo operations from different users

### Current Limitations
- We don't handle super complex conflicts (like two people editing the same stroke)
- Assumes decent internet for real-time collaboration
- Large groups might slow things down eventually