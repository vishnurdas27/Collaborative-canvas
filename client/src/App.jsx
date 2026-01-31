import { drawLine } from './canvas'
import { socket } from './websocket'; // Make sure websocket.js exports 'socket'
import './App.css'
import { useRef, useState, useEffect } from 'react'

function App() {
  const canvasRef = useRef(null)
  const [mouseDown, setMouseDown] = useState(false)
  const [color, setColor] = useState('#000000')
  const [brushSize, setBrushSize] = useState(5)
  const [tool, setTool] = useState('brush')
  const [cursors, setCursors] = useState({})
  const [userName, setUserName] = useState('')
  const [joined, setJoined] = useState(false)
  
  const [canvasRect, setCanvasRect] = useState({left: 0, top: 0})
  const prevPoint = useRef(null)
  const currentStrokeId = useRef(null)

  // 1. Window Resize Handling
  useEffect(() => {
    const updateRect = () => {
      if (canvasRef.current) {
        setCanvasRect(canvasRef.current.getBoundingClientRect());
      }
    };
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect);
    updateRect();
    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect);
    };
  }, [joined]);

  // 2. Socket Logic
  useEffect(() => {
    if (!joined || !canvasRef.current) return;
    const getContext = () => canvasRef.current?.getContext('2d');

    const handleDraw = ({prevPoint, currentPoint, color, width, isEraser}) => {
       const ctx = getContext();
       if(ctx) drawLine({ctx, currentPoint, prevPoint, color, width, isEraser});
    };

    socket.on('history', (history) => {
      const ctx = getContext();
      if(ctx) history.forEach((item) => drawLine({ctx, ...item}));
    });

    socket.on('draw', handleDraw);

    socket.on('clear', () => {
      const ctx = getContext();
      if(ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    });

    socket.on("redraw-canvas", (history) => {
      const ctx = getContext();
      if(ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        history.forEach((item) => drawLine({ctx, ...item}));
      }
    });

    socket.on('cursor-update', ({ userId, name, pos }) => {
      setCursors(prev => ({ ...prev, [userId]: { pos, name } }));
    });

    socket.on('cursor-remove', ({ userId }) => {
      setCursors(prev => {
        const newCursors = { ...prev };
        delete newCursors[userId];
        return newCursors;
      });
    });

    return () => {
      socket.off('draw'); socket.off('clear'); socket.off('history');
      socket.off('redraw-canvas'); socket.off('cursor-update'); socket.off('cursor-remove');
    }
  }, [joined]);

  // 3. Drawing Logic
  const computePointInCanvas = (e) => {
    const canvas = canvasRef.current;
    if(!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  const onMouseDown = (e) => {
    setMouseDown(true);
    const point = computePointInCanvas(e);
    prevPoint.current = point;
    currentStrokeId.current = Date.now().toString();
  }

  const onMouseMove = (e) => {
    const currentPoint = computePointInCanvas(e);
    if (!currentPoint) return;
    
    socket.emit('cursor-move', currentPoint);

    if (!mouseDown) return;
    
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const isEraser = tool === 'eraser';
    const strokeColor = isEraser ? '#FFFFFF' : color;

    drawLine({ ctx, currentPoint, prevPoint: prevPoint.current, color: strokeColor, width: brushSize, isEraser });
    
    socket.emit('draw', {
      prevPoint: prevPoint.current,
      currentPoint,
      color: strokeColor,
      width: brushSize,
      isEraser,
      strokeId: currentStrokeId.current
    });
    
    prevPoint.current = currentPoint;
  }

  const onMouseUp = () => {
    setMouseDown(false);
    prevPoint.current = null;
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if(canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      socket.emit('clear');
    }
  }

  // --- RENDER ---
  if (!joined) {
    return (
      <div className='join-wrapper'>
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className='join-card'>
          <div className="join-icon">🎨</div>
          <h1 className="join-title">Collaborative Canvas</h1>
          <p className="join-subtitle">Join the creative session.</p>
          <input 
            className="join-input" type='text' value={userName} 
            onChange={(e) => setUserName(e.target.value)} 
            placeholder='Enter your nickname...' autoFocus
            onKeyPress={(e) => { if (e.key === 'Enter' && userName.trim()) { socket.emit('join', userName.trim()); setJoined(true); }}}
          />
          <button className="join-btn" onClick={() => { if (userName.trim()) { socket.emit('join', userName.trim()); setJoined(true); }}}>
            Start Drawing 🚀
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className='app-container'>
      
      {/* Top Bar */}
      <nav className="navbar">
        <div className="logo">Collaborative Canvas</div>
      </nav>

      {/* Side User Panel */}
      <div className="users-panel">
        <div className="users-panel-header">
          <span>👥 Online</span>
          <span style={{background:'#e0e7ff', padding:'2px 6px', borderRadius:'6px', fontSize:'0.75rem'}}>
             {Object.keys(cursors).length + 1}
          </span>
        </div>
        <div className="users-list-scroll">
          <div className="user-tag me"><span>👤</span> {userName} (You)</div>
          {Object.keys(cursors).map(userId => (
             <div key={userId} className="user-tag other">
               <span style={{color: '#10b981'}}>●</span> {cursors[userId].name}
             </div>
          ))}
        </div>
      </div>

      {/* Main Canvas */}
      <div className="canvas-container">
        <div className="canvas-wrapper">
          {Object.keys(cursors).map(userId => {
             const c = cursors[userId];
             if(!c.pos) return null;
             // Simple mapping: Internal Canvas Coords -> CSS Coords
             // IMPORTANT: This works if canvas-wrapper width matches internal width ratio.
             // For perfect resizing, we might need % based logic, but px is safer for the assignment.
             return (
               <div key={userId} style={{
                 position: 'absolute', left: c.pos.x, top: c.pos.y,
                 pointerEvents: 'none', zIndex: 10,
                 transform: 'translate(-2px, -2px)'
               }}>
                 <svg width="24" height="24" viewBox="0 0 24 24" fill={color} stroke="white" strokeWidth="2">
                   <path d="M5.5 3.21l10.8 5.4c1.2.6 1.2 2.3 0 2.9l-4.5 2.3 2.3 4.5c.6 1.2-1.1 2.9-2.3 2.3l-2.3-4.5-5.4 10.8C3.4 27.5 1.5 26.6 2 25.2L5.5 3.21z"/>
                 </svg>
                 <span style={{background:'#8b5cf6', color:'white', padding:'2px 6px', borderRadius:'4px', fontSize:'10px'}}>
                   {c.name}
                 </span>
               </div>
             )
          })}
          <canvas
            ref={canvasRef}
            width={800} height={600}
            onMouseDown={onMouseDown} onMouseUp={onMouseUp} 
            onMouseMove={onMouseMove} onMouseLeave={onMouseUp}
            className='canvas-board'
          />
        </div>
      </div>

      {/* Taskbar */}
      <div className='taskbar'>
        <div className='tool-group'>
          <button className={tool === 'brush' ? 'active' : ''} onClick={() => setTool('brush')}>🖌️ Brush</button>
          <button className={tool === 'eraser' ? 'active' : ''} onClick={() => setTool('eraser')}>🧼 Eraser</button>
        </div>
        <div className='tool-group'>
          <label>Color</label>
          <input type='color' value={color} onChange={(e) => setColor(e.target.value)} disabled={tool === 'eraser'}/>
          <label style={{marginLeft:'10px'}}>Size</label>
          <input type='range' min='1' max='20' value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))}/>
        </div>
        <div className='tool-group'>
          <button onClick={() => socket.emit("undo")}>↩ Undo</button>
          <button onClick={clearCanvas} style={{color: '#ec4899'}}>🗑️ Clear</button>
        </div>
      </div>
    </div>
  )
}

export default App