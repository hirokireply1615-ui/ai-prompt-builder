// Pure Undo/Redo history manager (zero DOM dependencies)

function serializeSnapshot(snapshot) {
  return JSON.stringify(snapshot);
}

function deserializeSnapshot(raw) {
  return JSON.parse(raw);
}

export function createHistoryManager({ maxDepth = 40 } = {}) {
  const safeMax = Math.max(1, Number(maxDepth) || 40);
  const undoStack = [];
  const redoStack = [];

  return {
    push(snapshot) {
      if (snapshot === undefined || snapshot === null) return false;
      const serialized = serializeSnapshot(snapshot);
      if (undoStack.length > 0 && undoStack[undoStack.length - 1] === serialized) {
        return false;
      }
      undoStack.push(serialized);
      if (undoStack.length > safeMax) {
        undoStack.shift();
      }
      redoStack.length = 0;
      return true;
    },
    undo(currentSnapshot) {
      if (undoStack.length === 0) return null;
      const prev = undoStack.pop();
      if (currentSnapshot !== undefined && currentSnapshot !== null) {
        redoStack.push(serializeSnapshot(currentSnapshot));
        if (redoStack.length > safeMax) redoStack.shift();
      }
      return deserializeSnapshot(prev);
    },
    redo(currentSnapshot) {
      if (redoStack.length === 0) return null;
      const next = redoStack.pop();
      if (currentSnapshot !== undefined && currentSnapshot !== null) {
        undoStack.push(serializeSnapshot(currentSnapshot));
        if (undoStack.length > safeMax) undoStack.shift();
      }
      return deserializeSnapshot(next);
    },
    canUndo() {
      return undoStack.length > 0;
    },
    canRedo() {
      return redoStack.length > 0;
    },
    counts() {
      return { undo: undoStack.length, redo: redoStack.length };
    },
    clear() {
      undoStack.length = 0;
      redoStack.length = 0;
    }
  };
}
