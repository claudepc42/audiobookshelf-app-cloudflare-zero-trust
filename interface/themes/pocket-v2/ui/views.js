// What the picture on top of the big player can be. The landscapes are in world/lands.js
export const VIEWS = [
  { id: 'cover', name: 'This book’s cover' },
  { id: 'chapters', name: 'New every chapter', lands: ['meadow', 'coast', 'mountains', 'desert'] },
  ...['Meadow', 'Town', 'Forest', 'Coast', 'Mountains', 'Desert', 'Castle', 'Graveyard'].map((name) => ({ id: name.toLowerCase(), name, lands: [name.toLowerCase()] }))
]
