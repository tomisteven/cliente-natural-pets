export const CONTACT = {
    brand: 'Natural Pet S.R.L.',
    whatsapp: '5491163846849',
    phones: ['11 6098-4948', '11 6384-6849', '11 2656-4050'],
    email: 'naturalpetsrl@gmail.com',
    address: 'Av. Hipólito Yrigoyen 22061 - Glew',
    branches: [
        'Av. Hipólito Yrigoyen 22061 - Glew',
        'Méndez 108 - Glew',
        'Av. Pte. Perón 4803 - A. Korn',
        'Alsina 494 - Burzaco',
        'E. Burgwardt 1074 - Longchamps'
    ],
    zones: ['Adrogué', 'Burzaco', 'Longchamps', 'Glew', 'Guernica', 'A. Korn', 'San Vicente', 'Domselaar']
};

export const buildWhatsAppUrl = (phone = CONTACT.whatsapp, text = '') => {
    const clean = String(phone).replace(/\D/g, '');
    const query = text ? `?text=${encodeURIComponent(text)}` : '';
    return `https://wa.me/${clean}${query}`;
};
