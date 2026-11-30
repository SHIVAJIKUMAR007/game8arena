// Word pairs for Undercover: [civilian word, undercover word]. Each pair is two different things from the same world
// (two drinks, two animals, two jobs), never two names for the same thing: synonyms like Ocean and Sea get identical
// clues, so nobody can be found. Every word is used once. Which word each side gets is decided when a game starts.
export const WORD_PAIRS = [
  // food and drink
  ['Coffee', 'Tea'], ['Pizza', 'Burger'], ['Apple', 'Pear'], ['Milk', 'Yogurt'], ['Bread', 'Cake'], ['Butter', 'Cheese'],
  ['Chocolate', 'Vanilla'], ['Ice cream', 'Milkshake'], ['Orange', 'Lemon'], ['Soup', 'Salad'], ['Rice', 'Noodles'],
  ['Banana', 'Mango'], ['Popcorn', 'Chips'], ['Sandwich', 'Taco'], ['Honey', 'Jam'], ['Juice', 'Soda'],
  // animals
  ['Cat', 'Dog'], ['Lion', 'Tiger'], ['Bee', 'Wasp'], ['Rabbit', 'Hamster'], ['Shark', 'Dolphin'], ['Whale', 'Octopus'],
  ['Horse', 'Camel'], ['Owl', 'Parrot'], ['Snake', 'Lizard'], ['Frog', 'Turtle'], ['Penguin', 'Seal'], ['Monkey', 'Gorilla'],
  // places
  ['Beach', 'Desert'], ['River', 'Lake'], ['Cinema', 'Theatre'], ['Hotel', 'Apartment'], ['Mountain', 'Volcano'],
  ['Ocean', 'Swimming pool'], ['Castle', 'Church'], ['Garden', 'Forest'], ['Library', 'Museum'], ['Kitchen', 'Bathroom'],
  ['Pyramid', 'Skyscraper'], ['School', 'Office'], ['Airport', 'Train station'], ['Zoo', 'Farm'],
  // people and jobs
  ['Doctor', 'Nurse'], ['Teacher', 'Student'], ['Pirate', 'Viking'], ['Wizard', 'Knight'], ['Detective', 'Spy'],
  ['Magician', 'Clown'], ['Police officer', 'Firefighter'], ['Dentist', 'Barber'], ['Farmer', 'Fisherman'], ['Pilot', 'Astronaut'],
  // things
  ['Shirt', 'Jacket'], ['Pen', 'Pencil'], ['Spoon', 'Fork'], ['Sofa', 'Bed'], ['Window', 'Door'], ['Candle', 'Torch'],
  ['Wallet', 'Backpack'], ['Perfume', 'Soap'], ['Hammer', 'Axe'], ['Passport', 'Ticket'], ['Camera', 'Phone'],
  ['Mirror', 'Painting'], ['Pillow', 'Blanket'], ['Lipstick', 'Nail polish'], ['Umbrella', 'Raincoat'], ['Earrings', 'Necklace'],
  ['Watch', 'Calendar'], ['Map', 'Compass'], ['Laptop', 'Television'], ['Toothbrush', 'Comb'],
  // getting around
  ['Bicycle', 'Motorbike'], ['Train', 'Airplane'], ['Bus', 'Taxi'], ['Boat', 'Submarine'], ['Helicopter', 'Rocket'],
  ['Bridge', 'Tunnel'],
  // sport, music and fun
  ['Soccer', 'Rugby'], ['Tennis', 'Badminton'], ['Cricket', 'Baseball'], ['Skiing', 'Ice skating'], ['Chess', 'Cards'],
  ['Guitar', 'Violin'], ['Piano', 'Drums'], ['Birthday', 'Wedding'], ['Christmas', 'Halloween'], ['Tent', 'Cabin'],
  // nature and the sky
  ['Moon', 'Sun'], ['Rain', 'Snow'], ['Rose', 'Tulip'], ['Fire', 'Lightning'], ['Ghost', 'Zombie'],
]
