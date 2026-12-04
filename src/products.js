// Sample menu and KES prices for the Nairobi storefront. Confirm with the kitchen before launch.
export const products = [
  {
    id: 'ke-beef-pilau', name: 'Beef pilau & kachumbari', category: 'Everyday meals',
    price: 450, portion: '1 plate', diets: [], emoji: '🍛', color: '#d9ad61',
    description: 'Spiced rice with tender beef, served with tomato and onion kachumbari.',
    keywords: 'wali nyama rice lunch chakula'
  },
  {
    id: 'ke-chapati-beans', name: 'Chapati & beans', category: 'Everyday meals',
    price: 300, portion: '2 chapatis + beans', diets: ['Vegetarian'], emoji: '🫓', color: '#d4b98a',
    description: 'Two soft chapatis with a generous serving of beans in tomato gravy.',
    keywords: 'chapo madondo maharagwe lunch budget'
  },
  {
    id: 'ke-ugali-beef', name: 'Ugali, beef & sukuma', category: 'Everyday meals',
    price: 400, portion: '1 plate', diets: [], emoji: '🥘', color: '#a8b28a',
    description: 'A proper lunch: ugali, slow-cooked beef stew and sukuma wiki.',
    keywords: 'sima nyama greens kale lunch chakula'
  },
  {
    id: 'ke-githeri', name: 'Githeri special', category: 'Everyday meals',
    price: 250, portion: '1 bowl', diets: ['Vegan', 'Vegetarian'], emoji: '🫘', color: '#cfa582',
    description: 'Maize and beans cooked with potatoes, carrots and dhania.',
    keywords: 'mahindi maharagwe beans budget'
  },
  {
    id: 'ke-mukimo', name: 'Mukimo & beef stew', category: 'Everyday meals',
    price: 450, portion: '1 plate', diets: [], emoji: '🥬', color: '#a9b891',
    description: 'Mashed potatoes, greens, peas and maize with a side of beef stew.',
    keywords: 'irio nyama potatoes lunch'
  },
  {
    id: 'ke-chicken-biryani', name: 'Chicken biryani', category: 'Everyday meals',
    price: 550, portion: '1 plate', diets: [], emoji: '🍚', color: '#dfbd78',
    description: 'Coastal-style spiced rice with chicken in a rich tomato and yoghurt sauce.',
    keywords: 'kuku wali rice coast swahili'
  },
  {
    id: 'ke-nyama-choma', name: 'Nyama choma platter', category: 'Choma & grills',
    price: 950, portion: '½ kg goat + sides', diets: [], emoji: '🍖', color: '#bf9473',
    description: 'Grilled goat with ugali, kachumbari and pili pili on the side.',
    keywords: 'mbuzi roast meat barbeque sharing'
  },
  {
    id: 'ke-kuku-choma', name: 'Kuku choma & chips', category: 'Choma & grills',
    price: 600, portion: '¼ chicken + chips', diets: [], emoji: '🍗', color: '#d7aa70',
    description: 'A quarter grilled chicken with chips and fresh kachumbari.',
    keywords: 'chicken fries lunch'
  },
  {
    id: 'ke-chips-masala', name: 'Chips masala', category: 'Snacks & breakfast',
    price: 250, portion: '1 portion', diets: ['Vegetarian'], emoji: '🍟', color: '#d2a16c',
    description: 'Chips tossed in a tangy tomato masala with dhania and a little heat.',
    keywords: 'fries potatoes snack budget'
  },
  {
    id: 'ke-samosas', name: 'Beef samosas', category: 'Snacks & breakfast',
    price: 150, portion: '3 pieces', diets: [], emoji: '🥟', color: '#dbc694',
    description: 'Three crisp samosas filled with seasoned minced beef. Lemon on the side.',
    keywords: 'sambusa nyama snack breakfast budget'
  },
  {
    id: 'ke-chai-mandazi', name: 'Chai & mandazi', category: 'Snacks & breakfast',
    price: 150, portion: '3 mandazi + 300 ml chai', diets: ['Vegetarian'], emoji: '☕', color: '#c9ad8d',
    description: 'Three soft mandazi with a cup of Kenyan milk tea. A familiar start to the day.',
    keywords: 'tea mahamri breakfast kifungua kinywa budget'
  },
  {
    id: 'ke-family-pilau', name: 'Family pilau tray', category: 'Family sharing',
    price: 1600, portion: 'Serves 4', diets: [], emoji: '🍲', color: '#b8b68d',
    description: 'A sharing tray of beef pilau, kachumbari and four chapatis for the whole table.',
    keywords: 'wali nyama family office lunch group platter'
  }
];

export const CATEGORIES = ['All', ...new Set(products.map((product) => product.category))];
export const DIETS = ['All', 'Vegetarian', 'Vegan'];
export default products;
