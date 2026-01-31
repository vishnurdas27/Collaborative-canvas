// server/state-manager.js
let drawHistory = [];
let undoneActions = [];

const addDrawAction = (data) => {
    drawHistory.push(data);
    return data;
};

const getHistory = () => drawHistory;

const clearHistory = () => {
    drawHistory = [];
    undoneActions = [];
};

const undoLastAction = () => {
    if (drawHistory.length > 0) {
        const lastAction = drawHistory[drawHistory.length - 1];
        const lastStrokeId = lastAction.strokeId;

        const segmentsToUndo = drawHistory.filter(action => action.strokeId === lastStrokeId);
        drawHistory = drawHistory.filter(action => action.strokeId !== lastStrokeId);
        
        undoneActions.push(segmentsToUndo);
        return drawHistory; // Return new state
    }
    return null;
};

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