export interface Repair {
    id: string;
    piece: string;
    job: string;
    customer: string;
    email: string;
    due: string;
    price: string;
    notes: string;
    late?: boolean;
}

/** Invented, for a workshop that repairs furniture. */
export const repairs: Repair[] = [
    {
        id: '2038',
        piece: 'Walnut dining chair',
        job: 'New seat',
        customer: 'Tomas Reuter',
        email: 'tomas@example.com',
        due: '2026-12-18',
        price: '95',
        notes: 'Waiting for the webbing since Monday.',
        late: true,
    },
    {
        id: '2041',
        piece: 'Oak side table',
        job: 'Loose leg',
        customer: 'Nora Lindqvist',
        email: 'nora@example.com',
        due: '2027-01-08',
        price: '140',
        notes: 'The left leg is loose. Keep the old varnish.',
    },
    {
        id: '2042',
        piece: 'Pine chest of drawers',
        job: 'Two runners and a handle',
        customer: 'Iris Okafor',
        email: 'iris@example.com',
        due: '2027-01-09',
        price: '210',
        notes: 'The handle is in the top drawer.',
    },
    {
        id: '2044',
        piece: 'Beech stool',
        job: 'Wobbles',
        customer: 'Pau Serra',
        email: 'pau@example.com',
        due: '2027-01-12',
        price: '45',
        notes: '',
    },
    {
        id: '2045',
        piece: 'Cherry picture frame',
        job: 'Open corner',
        customer: 'Helen Marsh',
        email: 'helen@example.com',
        due: '2027-01-14',
        price: '60',
        notes: 'The glass stays with the customer.',
    },
    {
        id: '2047',
        piece: 'Ash garden bench',
        job: 'Sand and oil',
        customer: 'Tomas Reuter',
        email: 'tomas@example.com',
        due: '2027-01-19',
        price: '180',
        notes: 'Collect it with the van.',
    },
    {
        id: '2048',
        piece: 'Walnut jewellery box',
        job: 'New hinge and lock',
        customer: 'Amina Diallo',
        email: 'amina@example.com',
        due: '2027-01-21',
        price: '75',
        notes: '',
    },
    {
        id: '2050',
        piece: 'Elm table top',
        job: 'Long crack',
        customer: 'Jonas Beck',
        email: 'jonas@example.com',
        due: '2027-01-28',
        price: '320',
        notes: 'Two butterfly keys, in the same wood.',
    },
];

export function showDate(date: string): string {
    return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
    }).format(new Date(date));
}
