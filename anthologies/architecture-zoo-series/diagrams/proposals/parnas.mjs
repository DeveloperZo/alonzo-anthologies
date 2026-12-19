// Data for DIA-502, from Parnas 1972, "Changeability". Decisions 1 to 4 are the ones counted for both designs.
export const DEC = ['INPUT FORMAT', 'ALL LINES HELD IN MEMORY', 'FOUR CHARACTERS PER MACHINE WORD', 'CIRCULAR SHIFTS KEPT AS AN INDEX'];
export const STORAGE = [1, 2];
export const M1 = ['INPUT', 'CIRCULAR SHIFT', 'ALPHABETIZING', 'OUTPUT', 'MASTER CONTROL'];
export const M2 = ['LINE STORAGE', 'INPUT', 'CIRCULAR SHIFTER', 'ALPHABETIZER', 'OUTPUT', 'MASTER CONTROL'];
export const R1 = [[0], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4], [1, 2, 3]];
export const R2 = [[1], [0], [0], [2]];
