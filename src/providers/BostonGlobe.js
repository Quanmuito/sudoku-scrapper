const SudokuBoardProvider = require('../SudokuBoardProvider');
const { withDomPage, matrixFromIndexedCells, buildBoardResult } = require('./helper');

const BASE_URL = 'https://www.bostonglobe.com/games/sudoku';
const DIFFICULTY_PATHS = {
    easy: 'easy',
    medium: 'medium',
    hard: 'hard'
};

class BostonGlobeProvider extends SudokuBoardProvider {
    async getBoard(difficulty) {
        const normalizedDifficulty = String(difficulty || 'easy').toLowerCase();
        if (!DIFFICULTY_PATHS[normalizedDifficulty]) {
            throw new Error('Invalid difficulty. Use one of: easy, medium, hard.');
        }
        const url = `${BASE_URL}/${DIFFICULTY_PATHS[normalizedDifficulty]}/`;

        return withDomPage(url, async (page) => {
            const wrapperSelector = 'div.crossword.horizontally-centered.sudoku';
            const cellSelector = `${wrapperSelector} .box`;
            const timeoutMs = 30000;
            const pollIntervalMs = 250;
            const startedAt = Date.now();
            let boardFrame = null;

            while (!boardFrame && Date.now() - startedAt < timeoutMs) {
                for (const frame of page.frames()) {
                    try {
                        const count = await frame.locator(cellSelector).count();
                        if (count > 0) {
                            boardFrame = frame;
                            break;
                        }
                    } catch (error) {
                        continue;
                    }
                }
                if (!boardFrame) {
                    await page.waitForTimeout(pollIntervalMs);
                }
            }

            if (!boardFrame) {
                throw new Error('Sudoku iframe board not found.');
            }

            const cells = await boardFrame.evaluate(({ wrapperSelectorArg }) => {
                const wrapper = document.querySelector(wrapperSelectorArg);
                if (!wrapper) {
                    throw new Error('Sudoku wrapper not found in frame.');
                }

                const nodes = Array.from(wrapper.querySelectorAll('.box'));
                return nodes.map((cell, index) => {
                    const given = cell.classList.contains('prerevealed-box');
                    const rawText = (cell.querySelector('.letter-in-box')?.textContent || '').trim();
                    const parsedValue = Number(rawText);
                    const value = Number.isInteger(parsedValue) && parsedValue >= 1 && parsedValue <= 9 ? parsedValue : null;
                    return {
                        index,
                        value: given ? value : null,
                        given
                    };
                });
            }, { wrapperSelectorArg: wrapperSelector });

            const matrix = matrixFromIndexedCells(cells, 9);
            return buildBoardResult(matrix, this.inferSubgridDimensions.bind(this));
        });
    }
}

module.exports = BostonGlobeProvider;
