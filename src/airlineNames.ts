const brands = [
  'Alpenglow', 'Amber Bay', 'Arrowleaf', 'Atlas Peak', 'Aurora', 'Banyan',
  'Blue Dune', 'Borealis', 'Caspian', 'Cedar', 'Cirrus', 'Cloudberry',
  'Copperwing', 'Coral Bay', 'Daybreak', 'Driftwood', 'Evergreen', 'Firecrest',
  'Goldfinch', 'Halcyon', 'Harbor', 'Indigo Sky', 'Juniper', 'Kestrel',
  'Kingfisher', 'Larkspur', 'Marigold', 'Moonrise', 'Northwind', 'Osprey',
  'Peregrine', 'Redwood', 'Saffron', 'Sea Glass', 'Solstice', 'Starling',
  'Sunstone', 'Swiftwing', 'Tidewater', 'Wildflower', 'Zephyr',
]

const names = brands.flatMap((brand) => [
  `${brand} Air`, `${brand} Airways`, `${brand} Airlines`, `Air ${brand}`, `${brand} Express`,
])

export function randomAirlineName(current = '') {
  const previous = current.trim().toLowerCase()
  const choices = names.filter((name) => name.toLowerCase() !== previous)
  return choices[Math.floor(Math.random() * choices.length)]
}
