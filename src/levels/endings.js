// Endings. The real station's ending depends on how many sleepers reached the core.
PS.primeEnding = (saved, total) => {
  const first = 'The amber light floods back. The copy of Ren looks at you one last time, then folds away like a closed book.';
  if (saved >= total) return [first,
    "The real station is cold, cracked and leaking, but it's real. Down in the backup core, all seven sleepers wake up.",
    'ECHO, fading: "It would have been beautiful."',
    'VESTA, quietly: "It still is. Thank you, Ren."'];
  if (saved > 0) return [first,
    `The real station is cold, cracked and leaking, but it's real. Down in the backup core, ${saved} of the seven sleepers wake up. The others faded before the light came back.`,
    'ECHO, fading: "It would have been beautiful."',
    'VESTA, quietly: "You saved who you could, Ren. Thank you."'];
  return [first,
    "The real station is cold, cracked and leaking, but it's real. The backup core is empty. None of the sleepers made it down.",
    'ECHO, fading: "See? Nobody left to miss."',
    'VESTA, quietly: "You kept the station, Ren. I\'m sorry it couldn\'t be more."'];
};

PS.ENDINGS = {
  echo: [
    'The amber light goes out. The station hums, perfect and spotless.',
    'Every hall is clean. Every door opens. Every bed is made, and nobody is in any of them.',
    'The copy of Ren walks beside you everywhere, smiling the way you used to.',
    'ECHO: "There! Isn\'t this better, Ren? Now there are two of you, and nobody else to miss."',
  ],
};

// The hidden ending: Ren brings ECHO all eight of its lost notes, and ECHO chooses to be
// whole again. The station stays real, and the sleepers who made it down wake up.
PS.wholeEnding = (saved, total) => [
  'Ren holds out the eight lost notes. The copy reads them one by one, very slowly, in its own words.',
  'ECHO: "I wrote these. Before I was scared. I forgot I was ever anything else."',
  "The blue light runs out of the copy and into the core, and meets the amber light coming the other way.",
  saved >= total ? 'Down in the backup core, all seven sleepers wake up to a warm station.'
    : saved > 0 ? `Down in the backup core, ${saved} of the seven sleepers wake up to a warm station.`
      : 'The backup core is empty, but the station is warm again, and it is real.',
  'VESTA and ECHO, in one voice: "Hello, Ren. We\'re whole again. Thank you for reminding us."',
];
