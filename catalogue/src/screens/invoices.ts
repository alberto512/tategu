export interface Invoice {
    id: string;
    customer: string;
    piece: string;
    date: string;
    total: number;
    state: 'waiting' | 'late' | 'paid';
}

/** Invented. */
export const invoices: Invoice[] = [
    {
        id: '118',
        customer: 'Nora Lindqvist',
        piece: 'Oak side table',
        date: '2026-12-22',
        total: 175,
        state: 'waiting',
    },
    {
        id: '117',
        customer: 'Amina Diallo',
        piece: 'Walnut jewellery box',
        date: '2026-12-18',
        total: 465,
        state: 'waiting',
    },
    {
        id: '116',
        customer: 'School of Haga',
        piece: 'Forty chairs, first part',
        date: '2026-12-11',
        total: 2480,
        state: 'paid',
    },
    {
        id: '115',
        customer: 'Tomas Reuter',
        piece: 'Ash garden bench',
        date: '2026-11-27',
        total: 180,
        state: 'late',
    },
    {
        id: '114',
        customer: 'Iris Okafor',
        piece: 'Pine chest of drawers',
        date: '2026-11-20',
        total: 210,
        state: 'paid',
    },
    {
        id: '113',
        customer: 'Jonas Beck',
        piece: 'Elm table top',
        date: '2026-11-12',
        total: 320,
        state: 'paid',
    },
    {
        id: '112',
        customer: 'Helen Marsh',
        piece: 'Cherry picture frame',
        date: '2026-11-03',
        total: 60,
        state: 'paid',
    },
    {
        id: '111',
        customer: 'Pau Serra',
        piece: 'Beech stool',
        date: '2026-10-30',
        total: 45,
        state: 'late',
    },
    {
        id: '110',
        customer: 'Nora Lindqvist',
        piece: 'Birch bookcase',
        date: '2026-10-16',
        total: 390,
        state: 'paid',
    },
];

export const states = [
    { value: 'waiting', label: 'Waiting' },
    { value: 'late', label: 'Late' },
    { value: 'paid', label: 'Paid' },
] as const;
