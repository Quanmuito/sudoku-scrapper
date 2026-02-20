const SudokuBoardProvider = require('../SudokuBoardProvider');
const { withDomPage, matrixFromIndexedCells, buildBoardResult } = require('./helper');

const BASE_URL = 'https://www.nytimes.com/puzzles/sudoku';
const DIFFICULTY_PATHS = {
    easy: 'easy',
    medium: 'medium',
    hard: 'hard'
};

class NYTimesProvider extends SudokuBoardProvider {
    async getBoard(difficulty) {
        const normalizedDifficulty = String(difficulty || 'easy').toLowerCase();
        if (!DIFFICULTY_PATHS[normalizedDifficulty]) {
            throw new Error('Invalid difficulty. Use one of: easy, medium, hard.');
        }
        const url = `${BASE_URL}/${DIFFICULTY_PATHS[normalizedDifficulty]}`;

        return withDomPage(url, async (page) => {
            await page.waitForSelector('[data-testid^="sudoku-cell-"], [data-cell]');
            await page.waitForTimeout(500);

            const cells = await page.evaluate(() => {
                const nodes = Array.from(document.querySelectorAll('[data-cell], [data-testid^="sudoku-cell-"]'));
                const seen = new Set();

                return nodes
                    .map((el, index) => {
                        const rawIndex = el.getAttribute('data-cell');
                        const parsedIndex = Number(rawIndex);
                        const cellIndex = Number.isInteger(parsedIndex) && parsedIndex >= 0 ? parsedIndex : index;
                        if (seen.has(cellIndex)) {
                            return null;
                        }
                        seen.add(cellIndex);

                        const ariaLabel = (el.getAttribute('aria-label') || '').trim();
                        const parsedValue = Number(ariaLabel);
                        const value = Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : null;
                        const className = String(el.className || '');
                        const given = /prefilled|given|fixed|readonly|locked/i.test(className);

                        return {
                            index: cellIndex,
                            value,
                            given
                        };
                    })
                    .filter(Boolean);
            });
            const matrix = matrixFromIndexedCells(cells, 9);
            return buildBoardResult(matrix, this.inferSubgridDimensions.bind(this));
        });
    }
}

module.exports = NYTimesProvider;
