// Raaisels vir “Maak die pad oop!”. Moenie met die hand verander nie: gereedskap/japie-greyling/2_raaisels.py maak hulle.
// n: blokkies aan ’n kant. x: Pa se kolom. s: [soort, staan regop, kolom, ry]. skuiwe: die minste wat nodig is.
export const RAAISELS = {
  maklik: [
    {n: 5, x: 2, s: [["hooi", 0, 1, 1]], skuiwe: 1},
    {n: 5, x: 2, s: [["trog", 0, 2, 0], ["hooi", 0, 2, 2]], skuiwe: 2},
    {n: 5, x: 3, s: [["hooi", 0, 3, 0], ["hooi", 0, 2, 1], ["hooi", 1, 0, 2]], skuiwe: 2},
    {n: 5, x: 1, s: [["vate", 0, 0, 2], ["hooi", 0, 0, 1], ["vate", 1, 2, 1]], skuiwe: 3},
    {n: 5, x: 1, s: [["wa", 0, 0, 1], ["vate", 1, 3, 0], ["vate", 0, 1, 2], ["vate", 1, 0, 3]], skuiwe: 3},
  ],
  medium: [
    {n: 6, x: 4, s: [["wa", 0, 2, 2], ["trog", 0, 4, 0], ["trog", 1, 3, 0], ["vate", 0, 0, 1], ["hooi", 0, 2, 3]], skuiwe: 3},
    {n: 6, x: 1, s: [["hooi", 0, 0, 2], ["trog", 0, 3, 1], ["wa", 0, 2, 5], ["hooi", 0, 2, 0], ["vate", 0, 0, 3], ["vate", 0, 0, 1]], skuiwe: 4},
    {n: 6, x: 3, s: [["trog", 0, 4, 3], ["wa", 0, 3, 2], ["vate", 1, 4, 0], ["trog", 0, 0, 1], ["vate", 1, 2, 3], ["trog", 0, 2, 1]], skuiwe: 5},
    {n: 6, x: 2, s: [["wa", 0, 0, 0], ["vate", 1, 4, 1], ["hooi", 0, 1, 2], ["vate", 1, 0, 1], ["vate", 0, 4, 5], ["hooi", 1, 5, 0], ["hooi", 0, 1, 1]], skuiwe: 5},
    {n: 6, x: 3, s: [["wa", 0, 2, 1], ["hout", 0, 1, 2], ["vate", 0, 1, 4], ["vate", 0, 4, 2], ["trog", 0, 3, 0], ["hooi", 1, 5, 0], ["hooi", 0, 0, 0]], skuiwe: 6},
  ],
  moeilik: [
    {n: 6, x: 1, s: [["trog", 0, 3, 2], ["vate", 0, 3, 3], ["hout", 1, 0, 3], ["hooi", 0, 0, 0], ["wa", 1, 5, 2], ["hooi", 0, 1, 3], ["trog", 1, 2, 4], ["trog", 1, 3, 0]], skuiwe: 7},
    {n: 6, x: 4, s: [["wa", 1, 0, 3], ["vate", 0, 1, 1], ["trog", 0, 2, 5], ["vate", 0, 4, 1], ["trog", 0, 4, 2], ["hooi", 1, 1, 4], ["trog", 0, 4, 3], ["hooi", 1, 2, 2], ["hooi", 1, 5, 4]], skuiwe: 8},
    {n: 6, x: 1, s: [["wa", 1, 2, 1], ["vate", 0, 3, 5], ["vate", 1, 0, 4], ["hooi", 0, 0, 3], ["hooi", 0, 1, 0], ["trog", 1, 0, 0], ["hooi", 1, 5, 0], ["trog", 0, 3, 0], ["vate", 1, 3, 3]], skuiwe: 9},
    {n: 6, x: 4, s: [["hooi", 0, 4, 1], ["wa", 1, 2, 1], ["hooi", 1, 0, 4], ["hooi", 0, 1, 4], ["hout", 0, 1, 5], ["trog", 1, 5, 4], ["vate", 1, 3, 0], ["trog", 0, 4, 3], ["vate", 1, 1, 2], ["trog", 1, 3, 3]], skuiwe: 10},
    {n: 6, x: 2, s: [["vate", 0, 3, 3], ["vate", 0, 1, 0], ["hooi", 0, 4, 5], ["hout", 1, 0, 2], ["wa", 0, 3, 2], ["vate", 0, 4, 1], ["trog", 0, 1, 3], ["hooi", 1, 3, 0], ["hooi", 1, 1, 1], ["trog", 0, 4, 4]], skuiwe: 11},
  ],
};
