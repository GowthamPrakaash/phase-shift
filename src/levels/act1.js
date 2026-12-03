// Act 1: the two sides, the way to the core, and ECHO's theft (rooms 1-11).
ACT('ACT 1', 'TWO SIDES');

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
    T: { t: 'sign', text: 'Walk with {MOVE}. Jump with {JUMP}.' },
    U: { t: 'sign', text: 'This wall is AMBER: it only exists on the AMBER side. {SWITCH} switches you between the amber side and the blue side.' },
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
    Z: { t: 'exit', bonus: 'b1' }, // cracked panel: the way into a bonus room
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
    '#Z@            Uxx  yyVbbb     E #',
    '#####aaaa##bbbb########aaa##bbb###',
    '#zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz#',
    '##################################',
  ],
});

// ---------------------------------------------------------------- 4
L({
  title: 'HEAVY LIFTING',
  intro: [
    { who: 'ECHO', text: "That door opens with a button, and the button is on my side. You'll need something heavy to keep it down." },
    { who: 'VESTA', text: 'A box stays on whichever side you leave it. Use that.' },
    { who: 'REN', text: 'Where is everyone? The crew?' },
    { who: 'ECHO', text: "Oh, they all left! They're totally fine. Don't worry about them." },
  ],
  legend: {
    T: { t: 'sign', text: 'BOXES: {PRESS} {GRAB} to pick up a box, and {GRAB} again to put it down. A box you carry switches sides with you.' },
    W: { t: 'term', who: 'VESTA', text: 'When the core broke, I broke too. Half of me stayed here. The other half woke up in the copy and named itself ECHO. It is not me anymore.' },
    U: { t: 'sign', text: "BUTTONS stay down while something heavy sits on them, but only things on the button's own side count. The wire shows which door it opens." },
    c: { t: 'crate', layer: P },
    p: { t: 'plate', layer: E, id: 'p1' },
    D: { t: 'door', open: 'p1' },
  },
  labels: [
    { x: 4, y: 13, text: 'BOX', from: 'u' },
    { x: 12, y: 13, text: 'BUTTON', from: 'u', layer: E },
    { x: 16, y: 12, text: 'DOOR', from: 'l' },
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
    T: { t: 'sign', text: "{PRESS} {THROW} to throw a box. The shimmering strip is a MEMBRANE: any box that flies through it switches sides. People don't." },
    U: { t: 'sign', text: "Purple areas are NO-SWITCH ZONES. You can't switch sides inside them." },
    W: { t: 'term', who: 'CREW', text: "Seven of us got into the sleep pods before the doors sealed. If anyone finds this, wake us up when it's safe. - Asha" },
    c: { t: 'crate', layer: P },
    p: { t: 'plate', layer: E, id: 'p1' },
    D: { t: 'door', open: 'p1' },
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
    Z: { t: 'exit', bonus: 'b2', under: '~' }, // cracked panel: the way into a bonus room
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
    '######Z~~~~~###########zzzzzz#',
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
    D: { t: 'door', open: 'p1' },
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
    Z: { t: 'exit', bonus: 'b3' }, // cracked panel: the way into a bonus room
    T: { t: 'sign', text: "A TARGET lights up when a laser hits it. This door opens only while its target is DARK. A box blocks a laser, but only on the box's own side." },
    W: { t: 'term', who: 'VESTA', text: "If Ren keeps switching, I won't be here at the end. So I'm writing the truth down: the crew are alive, on my side. The copy has no one in it." },
    L: { t: 'emitter', dir: 'r' },
    R: { t: 'receptor', layer: P, id: 'r1' },
    D: { t: 'door', open: '!r1' },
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
    '#Z                       Db  #',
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
    D: { t: 'door', open: 'p1' },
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
    D: { t: 'door', open: '!r1' },
    // As Ren reaches for it, ECHO steals the amber crystal: only the blue one is left (Act 2 starts).
    P: { t: 'exit', layer: P, steal: true },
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
