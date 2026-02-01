let drawHistory = [];  
let undoneActions = [];  

// Add a new drawing action to the history
const addDrawAction = (data) => {
    drawHistory.push(data); 
    return data; 
};

// Get the entire drawing history
const getHistory = () => drawHistory;  

// Clear everything
const clearHistory = () => {
    drawHistory = [];  
    undoneActions = []; 
};

// Undo the last drawing action
const undoLastAction = () => {
    if (drawHistory.length > 0) {
        const lastAction = drawHistory[drawHistory.length - 1];
        const lastStrokeId = lastAction.strokeId;  

        const segmentsToUndo = drawHistory.filter(action => action.strokeId === lastStrokeId);
        drawHistory = drawHistory.filter(action => action.strokeId !== lastStrokeId);

        undoneActions.push(segmentsToUndo);
        return drawHistory;  
    }
    return null;  
};

// Redo the last undone action
const redoLastAction = () => {
    if (undoneActions.length > 0) {
        const segmentsToRedo = undoneActions.pop();
        drawHistory.push(...segmentsToRedo);  
        return drawHistory;
    }
    return null; 
};

module.exports = {
    addDrawAction,
    getHistory,
    clearHistory,
    undoLastAction,
    redoLastAction
};