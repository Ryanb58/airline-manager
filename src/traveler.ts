import { type Game, type Plane, stats, tier, models, opportunities, best, capacity, network } from './engine'
import { city } from './cities'
import { complexion, shirtColor } from './stories'
import { level } from './port'
import { festival } from './festivals'
import { connecting } from './links'
import { outbound, station } from './ground'

// A window-seat sample, not a second demand pool. These passengers pay the same
// fares as everyone else. Only the sixteen counters in Game travel with a save.
const regulars = [
  [
    'Jo Reyes',
    'Location scout',
    'Curious',
    'window seats',
    'I’m looking for a rooftop for the last shot of my film.',
    'From up here the highways look like the seams on a baseball.',
  ],
  [
    'Nell Fox',
    'Baker',
    'Early riser',
    'coffee',
    'Taking a sourdough starter to my sister. I bought it a tiny cooler.',
    'If the person next to me smells cinnamon, that’s my carry-on.',
  ],
  [
    'Arun Bell',
    'Civil engineer',
    'Meticulous',
    'short connections',
    'A new footbridge opens today. I drew the first line seven years ago.',
    'I count the rivets on the wing when I’m nervous.',
  ],
  [
    'Dani Lin',
    'Cellist',
    'Restless',
    'quiet lounges',
    'I’ve got an audition. I think the entire gate knows my warm-up now.',
    'That little chime before takeoff is the first note of my solo.',
  ],
  [
    'Bea Greene',
    'Florist',
    'Romantic',
    'souvenirs',
    'A friend is getting married. I promised to bring something blue.',
    'I press a flower between the pages of my diary in every city.',
  ],
  [
    'Zev Moss',
    'Script editor',
    'Night owl',
    'quiet lounges',
    'My writer has lost the ending. We’re going to hunt for it over lunch.',
    'I can tell when a passenger is reading a book I’ve worked on.',
  ],
  [
    'Iris Soto',
    'Marine biologist',
    'Adventurous',
    'window seats',
    'I’ve got an appointment with a very old sea turtle.',
    'I keep a tally of every whale I spot on the way home.',
  ],
  [
    'Kit Reed',
    'Comic artist',
    'Daydreamer',
    'coffee',
    'My first convention! What if someone asks me to draw hands?',
    'I’ve been sketching your ground crew as superheroes.',
  ],
  [
    'Ren Price',
    'Chess coach',
    'Patient',
    'short connections',
    'My youngest player made the finals. I’m bringing the lucky board.',
    'A good route map feels like a chess problem.',
  ],
  [
    'Uma Das',
    'Archivist',
    'Sentimental',
    'souvenirs',
    'I found my grandfather’s address in an old letter. I want to see it.',
    'I keep all my boarding passes in an old tea tin.',
  ],
  [
    'Ari Penn',
    'Stage manager',
    'Punctual',
    'short connections',
    'Last rehearsal before opening night. I packed two stopwatches.',
    'The baggage carousel has surprisingly good rhythm.',
  ],
  [
    'Mae Porter',
    'Sound recordist',
    'Attentive',
    'quiet lounges',
    'I’m collecting sounds for a museum. Your propellers made the cut.',
    'Every city has its own hum. Listen closely when the doors open.',
  ],
  [
    'Tony Park',
    'Cyclist',
    'Competitive',
    'fast baggage',
    'I want to ride from the airport to the coast before dinner.',
    'My bike is in the hold. I hope it likes the view in there.',
  ],
  [
    'Sal Blake',
    'Travel writer',
    'Sociable',
    'coffee',
    'I’m writing about the best breakfasts near the airport.',
    'I promised myself I’d try a new café on every trip.',
  ],
  [
    'Jean King',
    'Puppeteer',
    'Playful',
    'souvenirs',
    'The school booked a show. There’s a dragon in my suitcase.',
    'My dragon insists on collecting a postcard from every stop.',
  ],
  [
    'Lina Quill',
    'Ceramicist',
    'Careful',
    'fast baggage',
    'Thirty tiny porcelain birds are going to their first exhibition.',
    'I’ve wrapped each little bird in its own pair of socks.',
  ],
]
const bags = ['#f68944', '#2385ce', '#d74365', '#8c57b6', '#0b9994', '#ffa32b']
export function travelerLook(index: number) {
  return {
    name: regulars[index][0],
    color: shirtColor(index + 10),
    bag: bags[index % bags.length],
    ...complexion(index + 10),
  }
}
export const regularIndex = (p: Plane) => (p.flights + p.id - 1) % 16
export function traveler(s: Game, index: number, planeId?: number, concourse: boolean | string = false) {
  const airport = typeof concourse === 'string' ? concourse : 'SFO'
  const [name, role, trait, preference, why, aside] = regulars[index]
  const person = {
    ...travelerLook(index),
    name,
    role,
    trait,
    preference,
    why,
    flights: s.regulars?.[index] ?? 0,
  }
  const p =
    s.planes.find((x) => x.id === planeId && x.a && stats(s, x).pax > 0) ??
    s.planes.find((x) => (x.a === airport || x.b === airport) && stats(s, x).pax > 0)
  const ref = { ...person, from: airport, code: '', planeId: p?.id }
  if (!p)
    return {
      ...ref,
      thought: `I’m waiting for passenger flights to come back to ${city[airport].name}.`,
      action: 'Plan a flight',
      page: 'plan' as const,
      opts: { code: airport },
    }
  const q = stats(s, p)
  // The aircraft card switches to the return leg at touchdown.
  const from = !concourse && planeId === p.id ? (p.sec >= q.air ? station(p) : outbound(p)) : airport,
    code = from === p.a ? p.b : p.a
  const ticket = { ...ref, from, code }
  const ideas: {
    thought: string
    action: string
    page: 'airport' | 'build' | 'plane' | 'plan' | 'links' | 'festivals'
    opts: { id?: number; code?: string; b?: string; m?: number; hub?: string }
  }[] = []
  const event = festival(s)
  if (event?.code === code)
    ideas.push({
      thought: `${event.title} in ${city[code].name}! I wonder who else is flying in.`,
      action: 'See the event',
      page: 'festivals',
      opts: {},
    })
  const hub = s.hubs[from] ? from : code
  if (s.hubs[hub]) {
    const shops = [
      ['coffee', 'cafe', 'I could really go for an espresso at SFO. Even a tiny one.', 'Open a café', 0],
      [
        'souvenirs',
        'gift',
        'I’d love a shop at SFO where I could send a postcard home.',
        'Build a gift shop',
        1,
      ],
      [
        'quiet lounges',
        'vip',
        'Is there a quiet lounge at SFO yet? I have an hour of work to do.',
        'Design the lounge',
        2,
      ],
      [
        'fast baggage',
        'bags',
        'A faster belt at SFO would get us back in the air sooner.',
        'See baggage upgrades',
        1,
      ],
      [
        'window seats',
        'deck',
        'I’d pay for a spot at SFO where I could watch the planes land.',
        'Explore the deck',
        3,
      ],
    ] as const
    for (const [like, key, thought, action, rank] of shops)
      if (preference === like && !level(s, key, hub) && tier(s) >= rank && s.visited.length >= 3)
        ideas.push({ thought: thought.replace('SFO', hub), action, page: 'build', opts: { code: key, hub } })
  }
  const waiting = connecting(s, from)
  if (waiting && preference === 'short connections')
    ideas.push({
      thought: `I’m not the only one changing planes. ${waiting} waiting at ${from}!`,
      action: `Transfers at ${from}`,
      page: 'links',
      opts: { code: from },
    })
  if (q.demand > q.pax)
    ideas.push({
      thought: `I got one of just ${q.pax} tickets on ${p.name}. We could use a bigger plane!`,
      action: `Inspect ${p.name}`,
      page: 'plane',
      opts: { id: p.id },
    })
  if (!s.auto && q.fare !== 2 && best(s, p.m, p.a, p.b, p.kit).fare === 2)
    ideas.push({
      thought: `A little more legroom? I’d pay for that. Premium earns more here, too.`,
      action: 'Review fares',
      page: 'plane',
      opts: { id: p.id },
    })
  const gates = network(s).use[from] ?? 0
  if (gates >= capacity(s, from) && (s.hubs[from] ?? 0) < 5)
    ideas.push({
      thought: `Every gate at ${from} has a route. Where will the next plane park?`,
      action: 'Expand the hub',
      page: 'airport',
      opts: { code: from },
    })
  else {
    const m = Math.min(2, tier(s)),
      routes = opportunities(s, m, from).filter((x) => x.pax && x.net > 0)
    if (routes.length) {
      const b = routes[index % Math.min(5, routes.length)].b
      ideas.push({
        thought: `Any chance of a nonstop from ${from} to ${city[b].name}? Even a ${models[m].name} could get me there.`,
        action: `Preview ${from} → ${b}`,
        page: 'plan',
        opts: { code: from, b, m },
      })
    }
  }
  ideas.push({ thought: aside, action: `Explore ${city[code].name}`, page: 'airport', opts: { code } })
  if (!s.flights && !concourse) return { ...ticket, ...ideas.at(-1)! }
  if (person.flights >= 10 && person.flights % 10 === 0)
    return {
      ...ticket,
      thought: `That’s ${person.flights} flights with you now. I could do the safety briefing myself!`,
      action: 'See my flight',
      page: 'plane' as const,
      opts: { id: p.id },
    }
  return { ...ticket, ...ideas[(index + person.flights) % ideas.length] }
}
