export const drawLine = ({ ctx, currentPoint, prevPoint, color, width = 5, isEraser = false}) => {
    const {x: currX, y: currY} = currentPoint;
    const lineWidth = width;

    let startPoint = prevPoint ?? currentPoint;
    
    ctx.beginPath()
    ctx.lineWidth = lineWidth
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    
    if (isEraser) {
        // Use destination-out for proper erasing
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)'; // Color doesn't matter for destination-out
    } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = color;
    }
    
    ctx.moveTo(startPoint.x, startPoint.y)
    ctx.lineTo(currX, currY)
    ctx.stroke()
    
    // Reset composite operation
    ctx.globalCompositeOperation = 'source-over';
}