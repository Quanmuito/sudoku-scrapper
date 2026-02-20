class SudokuBoardProvider {
    inferSubgridDimensions(size) {
        if (!Number.isInteger(size) || size <= 0) {
            return { boxHeight: 1, boxWidth: 1 };
        }
        let boxHeight = Math.floor(Math.sqrt(size));
        while (boxHeight > 1 && size % boxHeight !== 0) {
            boxHeight--;
        }
        const boxWidth = size / boxHeight;
        return { boxHeight, boxWidth };
    }

    async getBoard() {
        throw new Error('getBoard() must be implemented by subclasses.');
    }
}

module.exports = SudokuBoardProvider;
