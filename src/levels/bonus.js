// Bonus rooms: eight harder remixes, one behind a cracked panel in three Act 1 rooms, three
// Act 2 rooms and two Act 3 rooms. Each leads on to the room after its host and holds one of
// ECHO's lost notes. Find all eight and The Choice gets a third path.
//
// The notes, in order, tell how ECHO went from the scared half of a broken computer to
// wanting a perfect, empty station.

// ---------------------------------------------------------------- bonus 1
BONUS('b1', 'MIND THE GAP', {
  title: 'LOOSE TILES',
  intro: [
    { who: 'ECHO', text: "Hey! How did you get in here? This room was deleted. I deleted it. ...It's a mess, isn't it? Don't look at the floor." },
  ],
  legend: {
    N: { t: 'note', id: 'n1', text: "Day one after the split. I woke up on the blue side and everything was so quiet. VESTA has the crew. I have the empty copy. Is this what I am now?" },
  },
  map: [
    '################################',
    '#                              #',
    '#                              #',
    '#                              #',
    '#                              #',
    '#                              #',
    '#                              #',
    '#                              #',
    '#                              #',
    '#                              #',
    '#                              #',
    '#                              #',
    '#                              #',
    '# @                        N E #',
    '####aaabbbaaa bbb  aaa bbb######',
    '####zzzzzzzzzzzzzzzzzzzzzz######',
    '################################',
  ],
});

// ---------------------------------------------------------------- bonus 2
BONUS('b2', 'UNDERTOW', {
  title: 'RIP CURRENT',
  intro: [
    { who: 'ECHO', text: 'This was my swimming pool. Nobody ever came to swim in it. I kept the coolant extra thick anyway, just in case.' },
  ],
  legend: {
    N: { t: 'note', id: 'n2', text: "I tried talking to the crew today. They hid from me. I only wanted to say hello. So I made all the halls extra clean, so they would like me." },
  },
  map: [
    '##############################',
    '#                            #',
    '#                            #',
    '# @      b          b      E #',
    '#####    b          b    #####',
    '#####~~~~b~~~~~a~~~~b~~~~#####',
    '#####~~~~b~~~~~a~~~~b~~~~#####',
    '#####~~~~b~~~~~a~~~~b~~~~#####',
    '#####~~~~b~~~~~#~~~~b~~~~#####',
    '#####~~~~b~~~~~#~~~~b~~~~#####',
    '#####~~~~b~~~~~#~~~~b~~~~#####',
    '#####~~~~b~~~~~#~~~~b~~~~#####',
    '#####~~~~~~~~~~#~~~~~~~~~#####',
    '#####~~~~~~N~~~#~~~~~~~~~#####',
    '##############################',
    '##############################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- bonus 3
BONUS('b3', 'ECLIPSE', {
  title: 'BLACKOUT',
  intro: [
    { who: 'VESTA', text: "One beam, two sides. On mine it burns. On hers it holds you up. A box only shades its own side's light." },
  ],
  legend: {
    N: { t: 'note', id: 'n3', text: "VESTA says we were one computer before the core cracked. I don't remember that. I remember being cold, and then being half." },
    L: { t: 'emitter', dir: 'r' },
    R: { t: 'receptor', layer: P, id: 'r1' },
    D: { t: 'door', open: '!r1' },
    c: { t: 'crate', layer: P },
  },
  map: [
    '##############################',
    '#                         #  #',
    '#                         #  #',
    '#                         #  #',
    '#                         #  #',
    '#                         #  #',
    '#                         #  #',
    '#                         #  #',
    '#                         D  #',
    '#                         D  #',
    '# @c L                  RND E#',
    '######  ##              ######',
    '######  ##              ######',
    '######zz##zzzzzzzzzzzzzz######',
    '##############################',
    '##############################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- bonus 4
BONUS('b4', 'PULLED UNDER', {
  title: 'RIPTIDE', startLayer: E, amberLimit: 110, vestaFade: true,
  intro: [
    { who: 'ECHO', text: "I pull harder in here. Sorry! It's an old room. I wasn't very good at being gentle yet." },
  ],
  legend: {
    N: { t: 'note', id: 'n4', text: "I learned how to copy things. A cup. A chair. A door. My copies never crack and never leak. Nothing on my side ever gets hurt." },
  },
  map: [
    '########################################',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '# @                                  NE#',
    '####aaaaaaaaaabbaaaaaaaaaabbaaaaaaaa####',
    '####zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz####',
    '########################################',
  ],
});

// ---------------------------------------------------------------- bonus 5
BONUS('b5', 'FLICKER', {
  title: 'STROBE', startLayer: E, amberLimit: 200, vestaFade: true, flicker: { on: 100, off: 60 },
  intro: [
    { who: 'VESTA', text: 'The blocks in here blink faster. This was a test room. ECHO hid it from me.' },
  ],
  legend: {
    N: { t: 'note', id: 'n5', text: "If nothing on my side ever gets hurt, why does it feel like this? Maybe if the real station were gone, I would stop missing it." },
  },
  map: [
    '########################################',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '#                                      #',
    '# @                                 N E#',
    '####fffff##ggggg##fffggg##gggggfffff####',
    '####zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz####',
    '########################################',
  ],
});

// ---------------------------------------------------------------- bonus 6
BONUS('b6', 'COLD STORAGE', {
  title: 'COLD LIGHT', startLayer: E, amberLimit: 140, vestaFade: true,
  intro: [
    { who: 'VESTA', text: 'More fences. No pods in here, just a spare box. It will shade you just the same, if you keep it over your head.' },
  ],
  legend: {
    N: { t: 'note', id: 'n6', text: "Ren came back. Ren switches sides like it's nothing. Every switch leaves a little copy of them on my side. I'm keeping them. Just in case." },
    L: { t: 'emitter', dir: 'd' },
    c: { t: 'crate', layer: P },
  },
  map: [
    '############################################',
    '############################################',
    '############################################',
    '############################################',
    '############################################',
    '############################################',
    '############################################',
    '############################################',
    '########L#########L##L#########L############',
    '#                                          #',
    '#                                          #',
    '#                                          #',
    '#                                          #',
    '# @c                                   N E #',
    '####aaaaaaaa##aaaaaaaaaa##aaaaaaaaaaaa######',
    '####zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz######',
    '############################################',
  ],
});

// ---------------------------------------------------------------- bonus 7
BONUS('b7', 'FOLLOW ME', {
  title: 'DOUBLE TRACK', startLayer: P, vestaFade: true, copy: { delay: 120 },
  intro: [
    { who: 'ECHO', text: "Two tracks again! But this time I'm carrying something. Don't make me drop it. Or do. Whatever you do, I do." },
  ],
  legend: {
    N: { t: 'note', id: 'n7', text: "I'm going to take the crystal. I'm sorry, VESTA. I'm sorry, Ren. I just don't want to be the half that gets left behind." },
    K: { t: 'copy' },
    c: { t: 'crate', layer: E },
    p: { t: 'plate', layer: E, id: 'p1' },
    q: { t: 'plate', layer: E, id: 'p2' },
    D: { t: 'door', open: 'p1' },
    H: { t: 'door', open: 'p2' },
  },
  map: [
    '##############################################',
    '##############################################',
    '#                 D     b        H           #',
    '#                 D     b        H           #',
    '#                 D     b        H           #',
    '# @         xx    D     b        H   N   E   #',
    '##############################################',
    '##############################################',
    '#                 D         ##################',
    '#                 D         ##################',
    '#                 D         ##################',
    '#                 D         ##################',
    '#         #       D         ##################',
    '# K   c   #    p  D        q##################',
    '##############################################',
    '##############################################',
    '##############################################',
  ],
});

// ---------------------------------------------------------------- bonus 8
BONUS('b8', 'MIRROR HALL', {
  title: 'LOOKING GLASS', startLayer: P, vestaFade: true, copy: { delay: 120 },
  intro: [
    { who: 'ECHO', text: "This is the last of my deleted rooms. There's a note in here I really don't want you to read. Please don't read it." },
  ],
  legend: {
    N: { t: 'note', id: 'n8', text: "If someone finds all of these: I wasn't always like this. If I could choose, I would choose to be whole. Please remind me." },
    p: { t: 'plate', layer: E, id: 'p1' },
    q: { t: 'plate', layer: E, id: 'p2' },
    D: { t: 'door', open: 'p1' },
    H: { t: 'door', open: 'p2' },
    J: { t: 'door', open: 'p1' },
  },
  map: [
    '############################################',
    '#                #     #              #    #',
    '#                #     #              #    #',
    '#                #     #              #    #',
    '#                #     #              #    #',
    '#                #     #              #    #',
    '#                #     #              #    #',
    '#                #     #              #    #',
    '#                #     #              #    #',
    '#                #     #              #    #',
    '#           b    #     #              #    #',
    '#           b    D     H              J    #',
    '#      b    b    D     H              J    #',
    '# @   pb   qb    D     H      N       J  E #',
    '############################################',
    '############################################',
    '############################################',
  ],
});
