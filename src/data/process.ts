/** The way from an empty page to a website, as a client goes through it. The window has a scene for each of these, in this order. */
export const STEPS = [
  {
    title: 'Plan',
    work: 'We talk about your business and decide which pages it needs.',
    result: 'A clear plan before anything is built.',
    address: 'untitled',
  },
  {
    title: 'Design',
    work: 'I choose colours, type and pictures, and put everything in its place.',
    result: 'A design you can see and still change easily.',
    address: 'design',
  },
  {
    title: 'Code',
    work: 'I turn the design into a real website, layer by layer.',
    result: 'Fast pages that Google can read.',
    address: 'localhost:3000',
  },
  {
    title: 'Payment',
    work: 'If you sell something, I connect the orders and the payment.',
    result: 'Customers can order and pay on your page.',
    address: 'localhost:3000/pay',
  },
  {
    title: 'Test',
    work: 'I try every button on phones and computers and repair what breaks.',
    result: 'A website that works on a small phone too.',
    address: 'preview',
  },
  {
    title: 'Launch',
    work: 'I put the website online at your own address.',
    result: 'A website that is open day and night.',
    address: null,
  },
];

/** The shop from Blink. It stands in the window until the visitor writes a name of their own. */
export const SAMPLE = {
  name: 'Saat Rong',
  headline: 'Seven colours, one glass.',
  products: ['Seven colours', 'Ginger lemon', 'Milk tea'],
};
export const OWN_PRODUCTS = ['Best seller', 'Something new', 'The classic'];
