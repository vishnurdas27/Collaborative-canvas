import { drawLine } from './canvas';
import { socket } from './websocket'; 
import './App.css';
import { useRef, useState, useEffect } from 'react';
import { MousePointer2 } from 'lucide-react';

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

  // Keep track of canvas position when window resizes or scrolls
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

  // Sets up drawing and cursor updates from the server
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

  // User started drawing - record the starting point
  const onMouseDown = (e) => {
    setMouseDown(true);
    const point = computePointInCanvas(e);
    prevPoint.current = point;
    currentStrokeId.current = Date.now().toString();  
  }

  // User is moving the mouse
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
    prevPoint.current = currentPoint;
  }

  // User stopped drawing
  const onMouseUp = () => {
    setMouseDown(false);
    prevPoint.current = null;
  }

  // Clear the entire canvas and tell everyone else to do the same
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if(canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      socket.emit('clear');
    }
  }

  //welcome screen
  if (!joined) {
    return (
      <div className='join-wrapper'>
        <div className="blob blob-1"></div>  
        <div className="blob blob-2"></div>
        <div className='join-card'>
          <div className="join-icon">🎨</div> 
          <h1 className="join-title">Collaborative Canvas</h1>
          <input 
            className="join-input" type='text' value={userName} 
            onChange={(e) => setUserName(e.target.value)} 
            placeholder='Enter your nickname...' autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter' && userName.trim()) { socket.emit('join', userName.trim()); setJoined(true); }}}
          />
          <button className="join-btn" onClick={() => { if (userName.trim()) { socket.emit('join', userName.trim()); setJoined(true); }}}>
            Start Drawing 🚀
          </button>
        </div>
      </div>
    )
  }

  // Main drawing interface 
  return (
    <div className='app-container'>
      {/* Navbar */}
      <nav className="navbar">
        <div className="logo">Collaborative Canvas</div>
      </nav>

      {/* Online Box */}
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

      {/* The main drawing area */}
      <div className="canvas-container">
        <div className="canvas-wrapper">
          {Object.keys(cursors).map(userId => {
             const c = cursors[userId];
             if(!c.pos) return null;
             return (
               <div key={userId} style={{
                  position: 'absolute',
                  left: c.pos.x, 
                  top: c.pos.y,
                  pointerEvents: 'none',
                  zIndex: 10,
                  transform: 'translate(-2px, -2px)' 
                }}>
                  <MousePointer2 
                    fill={color}      
                    color="white"       
                    size={20}           
                    strokeWidth={2}     
                  />
                  <span style={{
                    backgroundColor: '#8b5cf6', 
                    color: 'white', 
                    padding: '2px 6px', 
                    borderRadius: '4px', 
                    fontSize: '10px',
                    marginLeft: '12px' 
                  }}>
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

      {/* Bottom toolbar with drawing tools */}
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
          <button onClick={() => socket.emit("redo")}>↪ Redo</button>
          <button onClick={clearCanvas} style={{color: '#ec4899'}}>🗑️ Clear</button>
        </div>
      </div>
    </div>
  )
}

export default App