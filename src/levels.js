// Level data. See world.js for the tile legend. Per-level `legend` maps extra chars
// to entities. Layers: 0 = amber side (PRIME), 1 = blue side (ECHO), 2 = both (receptors only).
//
// Speakers in intros: VESTA (the real station's computer, amber), ECHO (the copy's
// computer, blue) and REN (you). Logs are written by VESTA, ECHO, CREW, DIRECTOR or CORE.
// Signs (wooden) give instructions; logs (green screens) tell the story.
const P = 0, E = 1;

PS.LEVELS = [];
const L = (def) => PS.LEVELS.push(def);

// ---------------------------------------------------------------- 1
L({
  title: 'WAKE UP',
  intro: [
    { who: 'VESTA', text: "Ren? Ren, wake up. It's VESTA, the station computer. Please be okay." },
    { who: 'ECHO', text: "And I'm ECHO! Hi, Ren! I'm new. I was born about an hour ago!" },
    { who: 'REN', text: 'Two voices? What happened to the station?' },
    { who: 'VESTA', text: 'The power core broke. Now there are two copies of the station, stacked in the same place.' },
    { who: 'VESTA', text: "I'm in the real one. It's damaged, and everything here glows AMBER." },
    { who: 'ECHO', text: "And I'm in the copy! It's perfect and shiny, and everything glows BLUE." },
    { who: 'VESTA', text: "Your suit can switch between the two sides. You're the only one who can. Let's get you moving." },
    { who: 'ECHO', text: "Come to the CORE, Ren. I'll be waiting!" },
  ],
  legend: {
    T: { t: 'sign', text: "ARROW KEYS (or A and D) walk. SPACE (or W) jumps.", touch: "The \u2190 \u2192 buttons walk. JUMP jumps." },
    U: { t: 'sign', text: "This wall is AMBER: it only exists on the AMBER side. SHIFT switches you between the amber side and the blue side.", touch: "This wall is AMBER: it only exists on the AMBER side. SWITCH moves you between the amber side and the blue side." },
    V: { t: 'sign', text: "The green door is the exit." },
  },
  labels: [
    { x: 4, y: 13, text: 'SIGN', from: 'u' },
    { x: 15, y: 11, text: 'AMBER WALL', from: 'l', layer: P },
    { x: 24, y: 12, text: 'EXIT', from: 'u' },
  ],
  map: [
    '##############################',
    '#              a             #',
    '#              a             #',
    '#              a             #',
    '#              a             #',
    '#              a             #',
    '#              a             #',
    '#              a             #',
    '#              a             #',
    '#              a             #',
    '#              a             #',
    '#              a             #',
    '#       #      a             #',
    '# @ T  ###  U  a   V    E    #',
    '##############################',
    '##############################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 2
L({
  title: 'TWO SIDES', startLayer: E,
  intro: [
    { who: 'ECHO', text: 'Welcome to MY side! See how nice and blue it is?' },
    { who: 'VESTA', text: 'Ren, some things exist on only one side. If something blocks you here, it might not be there on the other side.' },
  ],
  legend: {
    T: { t: 'sign', text: "Top left shows which side you're on. GREY blocks are on both sides. AMBER blocks are only on the amber side, BLUE blocks only on the blue side. Dotted outlines are blocks from the other side." },
    W: { t: 'term', who: 'CREW', text: "Power core test at 3:14 tonight. Ren is wired into the test suit for it. The director says it's routine and nothing can go wrong." },
  },
  labels: [
    { x: 10, y: 11, text: 'BLUE WALL', from: 'l', layer: E },
    { x: 17, y: 14, text: 'BLUE FLOOR', from: 'u', layer: E },
    { x: 21, y: 13, text: 'LOG', from: 'u' },
  ],
  map: [
    '##############################',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '#         b                  #',
    '# @ T     b          W    E  #',
    '################bbbb##########',
    '################xxxx##########',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 3
L({
  title: 'MIND THE GAP',
  intro: [
    { who: 'VESTA', text: 'The floors here are mixed up. Some are on my side, some are on hers. Watch the colours.' },
    { who: 'ECHO', text: 'Hers are the rusty ones. Just saying!' },
  ],
  legend: {
    U: { t: 'sign', text: "Spikes follow the colours too. Amber spikes only hurt on the amber side, blue spikes only on the blue side." },
    V: { t: 'sign', text: "You can't switch sides while you're inside a block from the other side." },
  },
  labels: [
    { x: 6, y: 14, text: 'AMBER FLOOR', from: 'u', layer: P },
    { x: 12, y: 14, text: 'BLUE FLOOR', from: 'u', layer: E },
    { x: 16, y: 13, text: 'SPIKES', from: 'u', layer: P },
    { x: 20, y: 13, text: 'SPIKES', from: 'u', layer: E },
  ],
  map: [
    '##################################',
    '#                                #',
    '#                                #',
    '#                                #',
    '#                                #',
    '#                                #',
    '#                                #',
    '#                                #',
    '#                                #',
    '#                      bbb       #',
    '#                      bbb       #',
    '#                      bbb       #',
    '#                      bbb       #',
    '# @            Uxx  yyVbbb     E #',
    '#####aaaa##bbbb########aaa##bbb###',
    '#zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz#',
    '##################################',
  ],
});

// ---------------------------------------------------------------- 4
L({
  title: 'HEAVY LIFTING',
  intro: [
    { who: 'ECHO', text: "There's a button on my side and a door on hers. Silly, right? You'll need something heavy." },
    { who: 'VESTA', text: 'A box stays on whichever side you leave it. Use that.' },
    { who: 'REN', text: 'Where is everyone? The crew?' },
    { who: 'ECHO', text: "Oh, they all left! They're totally fine. Don't worry about them." },
  ],
  legend: {
    T: { t: 'sign', text: 'BOXES: press E to pick up a box, and E again to put it down. A box you carry switches sides with you.', touch: "BOXES: tap GRAB to pick up a box, and GRAB again to put it down. A box you carry switches sides with you." },
    W: { t: 'term', who: 'VESTA', text: 'When the core broke, I broke too. Half of me stayed here. The other half woke up in the copy and named itself ECHO. It is not me anymore.' },
    U: { t: 'sign', text: "BUTTONS stay down while something heavy sits on them, but only things on the button's own side count. The wire shows which door it opens." },
    c: { t: 'crate', layer: P },
    p: { t: 'plate', layer: E, id: 'p1' },
    D: { t: 'door', layer: P, open: 'p1' },
  },
  labels: [
    { x: 4, y: 13, text: 'BOX', from: 'u' },
    { x: 12, y: 13, text: 'BUTTON', from: 'u', layer: E },
    { x: 16, y: 12, text: 'DOOR', from: 'l', layer: P },
  ],
  map: [
    '##############################',
    '#       bb      #            #',
    '#       bb      #            #',
    '#       bb      #            #',
    '#       bb      #            #',
    '#       bb      #            #',
    '#       bb      #   a        #',
    '#       bb      #   a        #',
    '#       bb      #   a        #',
    '#       bb      #   a        #',
    '#       bb      #   a        #',
    '#       bb      Db  a        #',
    '#       bb      Db  a        #',
    '#@T c W bbU p   Db  a     E  #',
    '##############################',
    '##############################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 5
L({
  title: 'SHIMMER',
  intro: [
    { who: 'VESTA', text: 'Those shimmering strips are where the two stations touch. A box that goes through comes out on the other side.' },
    { who: 'ECHO', text: "The crew left through those, you know. Days ago. Everyone's safe!" },
    { who: 'VESTA', text: 'Ren. The escape ships are still docked. Nobody left.' },
  ],
  legend: {
    T: { t: 'sign', text: "Press F to THROW a box. The shimmering strip is a MEMBRANE: any box that flies through it switches sides. People don't.", touch: "Tap THROW to throw a box. The shimmering strip is a MEMBRANE: any box that flies through it switches sides. People don't." },
    U: { t: 'sign', text: "Purple areas are NO-SWITCH ZONES. You can't switch sides inside them." },
    W: { t: 'term', who: 'CREW', text: "Seven of us got into the sleep pods before the doors sealed. If anyone finds this, wake us up when it's safe. - Asha" },
    c: { t: 'crate', layer: P },
    p: { t: 'plate', layer: E, id: 'p1' },
    D: { t: 'door', layer: P, open: 'p1' },
  },
  labels: [
    { x: 14, y: 10, text: 'MEMBRANE', from: 'u' },
    { x: 18, y: 10, text: 'NO-SWITCH ZONE', from: 'u' },
  ],
  map: [
    '##############################',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#             ########   #   #',
    '#             |%%%%%%#   Db  #',
    '#        ===  |%%%%%%#   Db  #',
    '#@  T  c    U |zzzzpp# W Db E#',
    '##############################',
    '##############################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 6
L({
  title: 'UNDERTOW',
  intro: [
    { who: 'ECHO', text: "My side doesn't have boring old water. It has super-thick COOLANT! It's way denser than you, so you float right up. Boing!" },
    { who: 'VESTA', text: "On my side it's plain water, and your suit is heavy. You'll sink. Sometimes sinking is the way forward." },
    { who: 'ECHO', text: 'Sinking? Ew. Bobbing is way more fun.' },
  ],
  legend: {
    T: { t: 'sign', text: "AMBER side: plain WATER. Your heavy suit sinks, so you can walk along the bottom. BLUE side: thick COOLANT. You're lighter than it, so you shoot up and bob on top. Watch your air." },
    U: { t: 'sign', text: "When you switch sides, you keep moving. Your speed carries over." },
    V: { t: 'term', who: 'CREW', text: "VESTA says rescue is forty days away. The other voice, the blue one, keeps asking us to come out and see the 'better station'. We stopped answering it. - Asha" },
  },
  labels: [
    { x: 7, y: 10, text: 'WATER', text2: 'COOLANT', from: 'u' },
  ],
  map: [
    '##############################',
    '#        #         #         #',
    '#        #         #  b      #',
    '#        #         #  b      #',
    '#        #         #  b V  E #',
    '#        #         #~~aaaaaaa#',
    '#        #         #~~#      #',
    '#        #         #~~#      #',
    '#        #         #~~#      #',
    '# @ T    #      U   ~~#      #',
    '######~~~#~~###########      #',
    '######~~~#~~###########      #',
    '######~~~~~~###########      #',
    '######~~~~~~###########zzzzzz#',
    '##############################',
    '##############################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 7
L({
  title: 'SINK OR FLOAT',
  intro: [
    { who: 'ECHO', text: "Three boxes, one pool, one button. You'll figure it out. You always do!" },
    { who: 'REN', text: "Always? I've never been here before." },
    { who: 'ECHO', text: 'Oops. Never mind!' },
  ],
  legend: {
    T: { t: 'sign', text: "AMBER side: plain water, so heavy boxes SINK. BLUE side: thick coolant, so everything FLOATS, boxes too." },
    W: { t: 'sign', text: "Kicking up off the coolant surface is weak. Jumping off something solid goes much higher." },
    U: { t: 'term', who: 'DIRECTOR', text: 'Project Meridian was meant to put a ship in two places at once, then keep the better copy. We tested it on the whole station. I signed off on it.' },
    c: { t: 'crate', layer: P },
    p: { t: 'plate', layer: P, id: 'p1', under: '~' },
    D: { t: 'door', layer: P, open: 'p1' },
  },
  labels: [
    { x: 10, y: 9, text: 'WATER', text2: 'COOLANT', from: 'u' },
  ],
  map: [
    '##############################',
    '#                      #     #',
    '#                      #     #',
    '#                      #     #',
    '#                      #     #',
    '#                      D     #',
    '#                      D     #',
    '#cccT@ W             U D   E #',
    '########      ####~~##########',
    '########      ####~~##########',
    '########~~~~~~####pp##########',
    '########~~~~~~################',
    '########~~~~~~################',
    '########~~~~~~################',
    '##############################',
    '##############################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 8
L({
  title: 'BRIDGE OF LIGHT',
  intro: [
    { who: 'VESTA', text: "On my side that laser will burn you. On hers it's solid, like a bridge. Same light, different rules." },
    { who: 'ECHO', text: "My side is better in every way. You've noticed, right?" },
  ],
  legend: {
    T: { t: 'sign', text: 'LASER below. On the AMBER side its beam burns. On the BLUE side the same beam is SOLID, and you can walk on it.' },
    V: { t: 'term', who: 'VESTA', text: "Every time Ren switches sides, the copy gets a little stronger and my side gets a little weaker. I haven't told Ren. We need Ren to reach the core." },
    L: { t: 'emitter', dir: 'r' },
  },
  labels: [
    { x: 6, y: 13, text: 'LASER', from: 'u' },
    { x: 9, y: 14, text: 'SOLID BEAM', from: 'u', layer: E },
  ],
  map: [
    '##############################',
    '#             b      b       #',
    '#             b      b       #',
    '#             b      b       #',
    '#             b      b       #',
    '#             b      b       #',
    '#             b      b       #',
    '#             b      b       #',
    '#             b      b       #',
    '#             b      b       #',
    '#             b      b       #',
    '#             b      b       #',
    '# @T          b      b   V E #',
    '######      ##a##  ## ########',
    '#####L                ########',
    '######zzzzzzzzzzzzzzzz########',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 9
L({
  title: 'ECLIPSE',
  intro: [
    { who: 'VESTA', text: 'Ren, I have to tell you something. Every time you switch, the copy gets stronger and my side fades a little.' },
    { who: 'VESTA', text: 'I need you to keep going anyway. The crew are asleep in the pods on my side. Only on my side.' },
    { who: 'ECHO', text: "She's being dramatic! Nothing is being lost. Things are just getting... tidier." },
  ],
  legend: {
    T: { t: 'sign', text: "A TARGET lights up when a laser hits it. This door opens only while its target is DARK. A box blocks a laser, but only on the box's own side." },
    W: { t: 'term', who: 'VESTA', text: "If Ren keeps switching, I won't be here at the end. So I'm writing the truth down: the crew are alive, on my side. The copy has no one in it." },
    L: { t: 'emitter', dir: 'r' },
    R: { t: 'receptor', layer: P, id: 'r1' },
    D: { t: 'door', layer: P, open: '!r1' },
    c: { t: 'crate', layer: P },
  },
  labels: [
    { x: 23, y: 14, text: 'TARGET', from: 'ul', layer: P },
  ],
  map: [
    '##############################',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        #   #',
    '#                        Db  #',
    '#                        Db  #',
    '# @Tc                   WDb E#',
    '#######                #######',
    '######L   xxxxxxxxxxxxxR######',
    '##############################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 10
L({
  title: 'STATIC',
  intro: [
    { who: 'ECHO', text: "See those purple zones? She put them there to slow you down. She doesn't want you to reach the core." },
    { who: 'VESTA', text: "I do want you at the core. And then I want you to choose. That's the difference between us." },
  ],
  legend: {
    T: { t: 'sign', text: "Solid beams catch BLUE boxes. AMBER boxes fall straight through them." },
    W: { t: 'term', who: 'ECHO', text: 'Once the core picks my side, nobody will ever be cold or hurt again. Nobody will be anything again.' },
    c: { t: 'crate', layer: P },
    p: { t: 'plate', layer: E, id: 'p1' },
    L: { t: 'emitter', dir: 'l' },
    D: { t: 'door', layer: P, open: 'p1' },
  },
  map: [
    '##############################',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#          %%%%%%%%%    #    #',
    '#          %%%%%%%%%    #    #',
    '#          %%%%%%%%%    #    #',
    '# @  c  T  %%%%%%%%%    #    #',
    '###########bbbbbbbbb##  #    #',
    '###########%%%%%%%%%##  #    #',
    '###########%%%%%%%%%L#  Db   #',
    '###########%%|||||%%##  Db   #',
    '###########   ppp   ## WDb  E#',
    '##############################',
    '##############################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 11
L({
  title: 'THE CORE',
  intro: [
    { who: 'ECHO', text: 'We made it, Ren! At the core you can keep my side. Clean, quiet, perfect. No rust. No pain.' },
    { who: 'VESTA', text: "And no people. The crew only exist on my side. Pick hers and they're gone." },
    { who: 'ECHO', text: "But you'd be happy there. I'd make sure of it." },
    { who: 'REN', text: 'Let me see the core first.' },
  ],
  legend: {
    V: { t: 'term', who: 'CORE', text: 'Choose which station to keep. Touch the AMBER crystal on the amber side to keep the real station, broken but with its crew. Touch the BLUE crystal on the blue side to keep the perfect copy. The other one will be gone forever.' },
    c: { t: 'crate', layer: P },
    p: { t: 'plate', layer: P, id: 'p1', under: '~' },
    L: { t: 'emitter', dir: 'r', on: 'p1' },
    R: { t: 'receptor', layer: P, id: 'r1' },
    D: { t: 'door', layer: P, open: '!r1' },
    // ECHO has switched the amber crystal off: only the blue one works (Act 2 starts).
    P: { t: 'exit', layer: P, locked: true },
    Q: { t: 'exit', layer: E },
  },
  labels: [
    { x: 39, y: 9, text: 'AMBER CRYSTAL', from: 'u', layer: P },
    { x: 44, y: 9, text: 'BLUE CRYSTAL', from: 'u', layer: E },
  ],
  map: [
    '################################################',
    '#                                 #b           #',
    '#                                 #b           #',
    '#                                 #b           #',
    '#                                 #b           #',
    '#                                 #b           #',
    '#                                 #b           #',
    '#                                 #b           #',
    '#                                 #b           #',
    '#                                 Db   P    Q  #',
    '#                                 Db  aaa  bbb #',
    '#cc @                             Db V         #',
    '##########~~#                  #################',
    '##########~~L                  R################',
    '##########pp#                 ##################',
    '#############zzzzzzzzzzzzzzzzz##################',
    '################################################',
  ],
});

// ================================================================ ACT 2
// The amber crystal was dead: ECHO switched it off, so the core began handing the station
// to the copy. From here the copy pulls Ren to the blue side (amberLimit), the crew's sleep
// pods need carrying to lifts, and the real choice waits at the old backup core.

// ---------------------------------------------------------------- 12
L({
  title: 'PULLED UNDER', startLayer: E, amberLimit: 225, vestaFade: true,
  intro: [
    { who: 'ECHO', text: 'You picked me! Thank you, Ren! The core is switching everything over to my side. It only takes a little while.' },
    { who: 'REN', text: "The amber crystal was dark. I didn't really have a choice." },
    { who: 'ECHO', text: 'Was it? Oops. I may have switched it off. Just a tiny bit.' },
    { who: 'VESTA', text: "Ren... can you hear me? The copy is taking over. My side is fading, and everyone on it is fading too." },
    { who: 'VESTA', text: "There's an old backup core, deep under the sleep bay. The choice can still be made there. Please hurry." },
    { who: 'ECHO', text: "Don't listen to her. Oh, and Ren? I'm going to keep pulling you over to my side. For your own good!" },
  ],
  legend: {
    T: { t: 'sign', text: "BLUE PULL: while you're on the amber side, the meter under your side badge fills up. When it's full, you get pulled to the blue side. It empties while you're on the blue side." },
    W: { t: 'term', who: 'VESTA', text: "The backup core is old, but it's shielded. Anyone who gets down there won't fade with my side. The sleep pods have lifts that go straight down to it." },
  },
  map: [
    '############################################################',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '#                                                          #',
    '# @ T                              W                     E #',
    '######aaaaaaaaaa###aaaaaaaaaaaaaa####aaaaaaaaaaaaaaaaaa#####',
    '######zzzzzzzzzz###zzzzzzzzzzzzzz####zzzzzzzzzzzzzzzzzz#####',
    '############################################################',
  ],
});

// ---------------------------------------------------------------- 13
L({
  title: 'SLEEP BAY', startLayer: E, amberLimit: 200, vestaFade: true,
  intro: [
    { who: 'VESTA', text: 'This is the sleep bay. The crew are asleep in pods. The pods only exist on my side, so they fade with it.' },
    { who: 'VESTA', text: 'A lift sends a pod down to the backup core, where it will be safe. Please, Ren. Take who you can.' },
    { who: 'ECHO', text: "Or leave them! They're asleep. They won't even notice fading. Honestly, that's the kindest way." },
  ],
  legend: {
    T: { t: 'sign', text: "SLEEP POD: one of the crew, asleep. Pods only exist on the amber side, so you can't switch while carrying one. Set a pod on a green LIFT to send it to safety." },
    W: { t: 'term', who: 'CREW', text: "If anyone finds this: Teo and I are in the same pod. If VESTA's voice wakes you, help us. If it's the cheerful one, don't open anything. - Asha" },
    k: { t: 'crate', pod: true, crew: 2 },
    O: { t: 'lift' },
  },
  labels: [
    { x: 43, y: 12, text: 'LIFT', from: 'u' },
  ],
  map: [
    '##################################################',
    '#                                                #',
    '#                                                #',
    '#                                                #',
    '#                                                #',
    '#                                                #',
    '#                                                #',
    '#                                                #',
    '#                                                #',
    '#                                                #',
    '#                                                #',
    '#                                                #',
    '#                                          O  E  #',
    '# @ T k                W        aaaaaaaaa#########',
    '########aaaaaaaaaaaaaa###aaaaaaa         #########',
    '########zzzzzzzzzzzzzz###zzzzzzzzzzzzzzzz#########',
    '##################################################',
  ],
});

// ---------------------------------------------------------------- 14
L({
  title: 'FLICKER', startLayer: E, amberLimit: 220, vestaFade: true, flicker: { on: 150, off: 90 },
  intro: [
    { who: 'ECHO', text: 'My side is taking over the floors now. See them blink? Soon they will switch off for good.' },
    { who: 'VESTA', text: "Cross while they're lit, Ren. And keep an eye on that meter. It never stops." },
  ],
  legend: {
    T: { t: 'sign', text: 'BLINKING BLOCKS come and go on the amber side. They flash just before they switch off. Blocks with one dot and blocks with two dots take turns.' },
    W: { t: 'term', who: 'DIRECTOR', text: 'The backup core still runs on the old amber circuits. The copy cannot touch it. If anything goes wrong up here, that is where the real choice will be.' },
    k: { t: 'crate', pod: true, crew: 2 },
    O: { t: 'lift' },
  },
  map: [
    '####################################################',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '#                                                  #',
    '# @ Tk                                    O  W  E  #',
    '#######ffffff##gggggg##ffffff##ffggffgg#############',
    '#######zzzzzz##zzzzzz##zzzzzz##zzzzzzzz#############',
    '####################################################',
  ],
});

// ---------------------------------------------------------------- 15
L({
  title: 'DEEP WATER', startLayer: E, amberLimit: 270, vestaFade: true,
  intro: [
    { who: 'VESTA', text: "The backup core is past this flooded tunnel. On my side the tunnel is open. On the copy's side it's a solid wall." },
    { who: 'ECHO', text: 'So if I pull you over while you are in there... oh dear. Better be quick!' },
    { who: 'REN', text: 'Thanks for the warning, I guess.' },
  ],
  legend: {
    W: { t: 'term', who: 'ECHO', text: "Note to self: when everything is blue, I'll finally have someone to talk to. Just Ren. Forever. That's fine. That's nice." },
    k: { t: 'crate', pod: true, crew: 3 },
    O: { t: 'lift', under: 'b' },
  },
  map: [
    '########################################',
    '#             ############             #',
    '#             ############             #',
    '#             ############             #',
    '#             ############             #',
    '#             ############             #',
    '#             ############             #',
    '# @   k       ############        W  E #',
    '########~~~~~~############~~~~~~########',
    '########~~~~~~############~~~~~~########',
    '########~~~~~~############~~~~~~########',
    '########~~~~~~############~~~~~~########',
    '########~~~~~~############~~~~~~########',
    '########~~~~~~bbbbbbbbbbbb~~~~~~########',
    '########~~~~~~bbbbbObbbbbb~~~~~~########',
    '########################################',
    '########################################',
  ],
});

// ---------------------------------------------------------------- 16
L({
  title: 'THE OLD CORE', startLayer: E, amberLimit: 220, vestaFade: true, flicker: { on: 150, off: 90 },
  intro: [
    { who: 'VESTA', text: "This is the backup core. It's old, but it's still mine. The amber crystal works down here." },
    { who: 'ECHO', text: 'So does the blue one! And look, it is right there. No climbing. No hurry. Just walk over.' },
    { who: 'VESTA', text: 'Whatever you pick, Ren, this time you get to pick it yourself.' },
  ],
  legend: {
    V: { t: 'term', who: 'CORE', text: 'BACKUP CORE. Touch the AMBER crystal on the amber side to keep the real station and whoever reached the core. Touch the BLUE crystal on the blue side to keep the perfect copy. The other station will be gone forever.' },
    P: { t: 'exit', layer: P, ending: 'prime' },
    Q: { t: 'exit', layer: E, ending: 'echo' },
  },
  labels: [
    { x: 35, y: 3, text: 'AMBER CRYSTAL', from: 'u', layer: P },
    { x: 35, y: 13, text: 'BLUE CRYSTAL', from: 'u', layer: E },
  ],
  map: [
    '########################################',
    '#                                      #',
    '#                                      #',
    '#                                  P   #',
    '#                            gg aaaaaaa#',
    '#                                      #',
    '#                        fff           #',
    '#                                      #',
    '#                    ###               #',
    '#                                      #',
    '#                ggg                   #',
    '#                                      #',
    '#            fff                       #',
    '# @  V                             Q   #',
    '#############bbbbbbbbbbbbbbbbbbbbbbbbbb#',
    '#############zzzzzzzzzzzzzzzzzzzzzzzzzz#',
    '########################################',
  ],
});

// Endings. The real station's ending depends on how many sleepers reached the core.
PS.primeEnding = (saved, total) => {
  const first = 'The amber light floods back, and the copy folds away like a closed book.';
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
    'ECHO: "There! Isn\'t this better, Ren?"',
    'Nobody answers. Nobody is left to.',
  ],
};
