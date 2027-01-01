import { cities, type City } from './cities'
import type { Game } from './engine'

// World levels are permanent traffic rights. They never replace range and runway checks.
const codes = (list: string) => (c: City) => list.split(' ').includes(c.code)
const region = (name: string) => (c: City) => c.region === name
const countries =
  (...names: string[]) =>
  (c: City) =>
    names.includes(c.country)
const bands: [number, string, (c: City) => boolean][] = [
  [0, 'California', codes('SFO LAX SAN SMF SJC FAT PSP SNA BUR OAK SBA MRY BFL ACV SBP STS RDD')],
  [300, 'Nevada', codes('LAS RNO')],
  [900, 'Oregon', codes('PDX EUG MFR')],
  [1600, 'Arizona & Utah', codes('PHX TUS SLC')],
  [2600, 'Washington & Idaho', codes('SEA GEG BOI')],
  [4500, 'Mountain states', codes('BZN JAC DEN ABQ')],
  [7500, 'Canada', countries('Canada')],
  [12500, 'Mexico', countries('Mexico')],
  [20000, 'Texas & the South', codes('ELP DFW IAH AUS MSY MEM BNA ATL MCO MIA CLT')],
  [35000, 'Midwest & Atlantic coast', codes('MCI MSP ORD DTW IAD PHL JFK BOS')],
  [65000, 'Alaska & Hawaii', codes('ANC JNU HNL OGG')],
  [100000, 'Central America & Caribbean', region('North America')],
  [250000, 'Iceland, Ireland & UK', countries('Iceland', 'Ireland', 'United Kingdom')],
  [500000, 'Andean countries', countries('Colombia', 'Ecuador', 'Peru', 'Bolivia')],
  [1000000, 'Western Europe', codes('PDL LIS MAD BCN PMI CDG NCE LYS BRU AMS')],
  [2000000, 'Brazil & Southern Cone', region('South America')],
  [4000000, 'Central Europe & Italy', codes('FRA MUC BER ZRH MXP FCO VCE VIE PRG WAW BUD')],
  [7500000, 'Japan & South Korea', countries('Japan', 'South Korea')],
  [15000000, 'Nordics & Eastern Europe', region('Europe')],
  [30000000, 'North & West Africa', codes('CMN RAK TUN CAI SID DSS ACC LOS')],
  [50000000, 'Middle East & Central Asia', codes('DXB DOH RUH JED AMM TBS TAS ALA OVB VVO')],
  [85000000, 'South Asia', codes('KHI DEL BOM BLR CCU KTM DAC CMB MLE')],
  [150000000, 'East & Southern Africa', region('Africa')],
  [250000000, 'China & Taiwan', countries('China', 'Taiwan')],
  [400000000, 'Southeast Asia', region('Asia')],
  [700000000, 'Australia', countries('Australia')],
  [1200000000, 'New Zealand & Pacific islands', region('Oceania')],
]
export const zones = bands.map(([miles, name], index) => ({
  miles,
  name,
  index,
  airports: cities.filter((c) => bands.findIndex((b) => b[2](c)) === index),
}))
export const zone: Record<string, (typeof zones)[number]> = Object.fromEntries(
  zones.flatMap((z) => z.airports.map((c) => [c.code, z])),
)
export const reach = (s: Game) => zones.findLastIndex((z) => s.unlock || s.miles >= z.miles)
export const accessible = (s: Game, b: string) =>
  s.unlock || s.miles >= zone[b].miles || s.visited.includes(b) || !!s.order?.stops.includes(b)
export const legMiles = (km: number) => Math.round(km / 1.609344)
