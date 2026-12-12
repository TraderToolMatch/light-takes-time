import distances from './distances.json';

const { routes, speed } = distances;

type Explanation = {
  title: string; question: string; summary: string; subtitle: string;
  detail: string; experiment: string; source: string;
};

const copy: Record<string, Explanation> = {
  'earth-moon': {
    title: 'Light Travel Time from Earth to the Moon',
    question: 'How long does light take to reach the Moon from Earth?',
    summary: 'Light takes about 1.28 seconds to travel from Earth to the Moon at their average distance. A signal travelling there and back takes about 2.56 seconds.',
    subtitle: 'Why is there a pause in a lunar conversation?',
    detail: 'Radio waves travel at the same speed as visible light in a vacuum. If an astronaut on the Moon could answer you instantly, the first sound of their reply would still arrive more than two and a half seconds after you finished speaking. The actual delay also depends on the Moon’s position and the equipment at each end.',
    experiment: 'Select Overview and play at 1×. Count one second from departure. The pulse has already travelled almost 300,000 km, but it still has about 84,600 km to go. This is the one journey shown with both the sizes and separation of the two bodies to scale.',
    source: 'https://science.nasa.gov/earth/facts/',
  },
  'sun-earth': {
    title: 'How Long Does Sunlight Take to Reach Earth?',
    question: 'How long does sunlight take to reach Earth?',
    summary: 'Sunlight takes about 8 minutes and 19 seconds to reach Earth at a distance of one astronomical unit. That is roughly 499 seconds, often rounded to 8 minutes and 20 seconds.',
    subtitle: 'Why does the time change during the year?',
    detail: 'Earth follows a slightly elliptical orbit. In early January, light covers about 147.1 million km in 8 minutes 11 seconds. In early July, it covers about 152.1 million km in 8 minutes 27 seconds. The extra 5 million km account for nearly 17 seconds of travel.',
    experiment: 'Start at 1× and pause after one minute. Light has travelled nearly 18 million km, only about 12% of the way to Earth. Switch to 10× to watch the rest of the trip in about 44 seconds.',
    source: 'https://science.nasa.gov/earth/facts/',
  },
  'sun-mars': {
    title: 'How Long Does Sunlight Take to Reach Mars?',
    question: 'How long does sunlight take to reach Mars?',
    summary: 'Sunlight takes about 12 minutes and 41 seconds to reach Mars at its average distance of 228 million km. That is about 4 minutes and 22 seconds longer than the trip to Earth.',
    subtitle: 'Is this the delay for a message to a Mars rover?',
    detail: 'A message to a rover starts on Earth. The two planets move around the Sun on different orbits, so the distance between them changes. Subtracting their average distances from the Sun gives the gap between the two average orbital radii. It only approximates a radio link when the planets line up on the same side of the Sun.',
    experiment: 'Open Overview and pause at 8 minutes 19 seconds of simulated time. The pulse has reached the radius of Earth’s orbit. It still has about 78.4 million km left to travel before reaching Mars.',
    source: 'https://science.nasa.gov/mars/facts/',
  },
  'sun-jupiter': {
    title: 'How Long Does Sunlight Take to Reach Jupiter?',
    question: 'How long does sunlight take to reach Jupiter?',
    summary: 'Sunlight takes about 43 minutes and 17 seconds to reach Jupiter at an average distance of 778.5 million km. The trip takes about 5.2 times as long as sunlight’s journey to Earth.',
    subtitle: 'How far has the light travelled after half an hour?',
    detail: 'In 1,800 seconds, light covers about 539.6 million km. That puts it well beyond the average orbital radius of Mars, with another 238.9 million km to go. Even at light speed, the remaining trip takes longer than the full trip from the Sun to Mars.',
    experiment: 'Play at 100× to watch the journey in about 26 seconds. In Overview, look for the Earth and Mars orbit markers. The pulse passes both in the first eight seconds of playback.',
    source: 'https://science.nasa.gov/jupiter/jupiter-facts/',
  },
};

export const speedSource = 'https://physics.nist.gov/cuu/Constants/Value/c.html';
const label = (name: string) => name[0].toUpperCase() + name.slice(1);
export const guides = routes.map(route => {
  const seconds = route.km / speed;
  const time = seconds < 60 ? seconds.toFixed(2) + ' s'
    : Math.floor(seconds/60) + ' min ' + Math.round(seconds%60) + ' s';
  return { ...route, ...copy[route.id], time, seconds, path: '/light-travel-time/' + route.slug,
    label: label(route.from) + ' → ' + label(route.to), destination: label(route.to) };
});
