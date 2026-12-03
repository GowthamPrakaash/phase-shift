// Act 2: the copy takes over and the sleepers fade (rooms 12-19).
// ECHO stole the amber crystal, so the core began handing the station
// to the copy. From here the copy pulls Ren to the blue side (amberLimit), the crew's sleep
// pods need carrying to lifts, and Ren heads for the old backup core, where ECHO is waiting.

ACT('ACT 2', 'FADING');

// ---------------------------------------------------------------- 12
L({
  title: 'PULLED UNDER', startLayer: E, amberLimit: 225, vestaFade: true,
  intro: [
    { who: 'ECHO', text: 'You picked me! Thank you, Ren! The core is switching everything over to my side. It only takes a little while.' },
    { who: 'REN', text: "I didn't pick you. You stole the other crystal." },
    { who: 'ECHO', text: "Borrowed! Forever. That's basically the same thing." },
    { who: 'VESTA', text: "Ren... can you hear me? It's started. My side is fading, and everyone on it is fading with it." },
    { who: 'VESTA', text: 'The backup core is far below us. The choice can still be made there. Keep going down, and please hurry.' },
    { who: 'ECHO', text: "Don't listen to her. Oh, and Ren? I'm going to keep pulling you over to my side. For your own good!" },
  ],
  legend: {
    Z: { t: 'exit', bonus: 'b4' }, // cracked panel: the way into a bonus room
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
    '# @ T                              W                     EZ#',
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
    Z: { t: 'exit', bonus: 'b5' }, // cracked panel: the way into a bonus room
    T: { t: 'sign', text: 'BLINKING BLOCKS come and go on the amber side. They flash just before they switch off. Blocks with one dot and blocks with two dots take turns.' },
    W: { t: 'term', who: 'DIRECTOR', text: 'The backup core still runs on the old amber circuits. The copy cannot touch it. If anything goes wrong up here, that is where the real choice will be.' },
    k: { t: 'crate', pod: true, crew: 1 },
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
    '#Z@ Tk                                    O  W  E  #',
    '#######ffffff##gggggg##ffffff##ffggffgg#############',
    '#######zzzzzz##zzzzzz##zzzzzz##zzzzzzzz#############',
    '####################################################',
  ],
});

// ---------------------------------------------------------------- 15
L({
  title: 'DEEP WATER', startLayer: E, amberLimit: 270, vestaFade: true,
  intro: [
    { who: 'VESTA', text: "The way to the backup core runs through this flooded tunnel. On my side the tunnel is open. On the copy's side it's a solid wall." },
    { who: 'ECHO', text: 'So if I pull you over while you are in there... oh dear. Better be quick!' },
    { who: 'REN', text: 'Thanks for the warning, I guess.' },
  ],
  legend: {
    W: { t: 'term', who: 'ECHO', text: "Note to self: when everything is blue, I'll finally have someone to talk to. Just Ren. Forever. That's fine. That's nice." },
    k: { t: 'crate', pod: true, crew: 1 },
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
  title: 'THE CLIMB', startLayer: E, amberLimit: 220, vestaFade: true, flicker: { on: 150, off: 90 },
  intro: [
    { who: 'VESTA', text: 'The way down to the backup core starts at the top of this hall. Past it is the cold storage, then the core.' },
    { who: 'ECHO', text: "Up there? On those blinking steps? I'll just keep pulling you back down, then. It's a game! I love games." },
    { who: 'VESTA', text: 'Hurry, Ren. My voice is getting thin.' },
  ],
  legend: {
    W: { t: 'term', who: 'DIRECTOR', text: 'Moved the spare pods down to cold storage, behind the laser fences. Nothing from the blue side can get past those. Nothing from our side can either, unless it is carrying something of ours.' },
  },
  map: [
    '########################################',
    '#                                      #',
    '#                                      #',
    '#                                  E   #',
    '#                            gg aaaaaaa#',
    '#                                      #',
    '#                        fff           #',
    '#                                      #',
    '#                    ###               #',
    '#                                      #',
    '#                ggg                   #',
    '#                                      #',
    '#            fff                       #',
    '# @  W                                 #',
    '#############bbbbbbbbbbbbbbbbbbbbbbbbbb#',
    '#############zzzzzzzzzzzzzzzzzzzzzzzzzz#',
    '########################################',
  ],
});

// ---------------------------------------------------------------- 17
L({
  title: 'COLD STORAGE', startLayer: E, amberLimit: 240, vestaFade: true,
  intro: [
    { who: 'VESTA', text: 'Cold storage. Spare pods are kept here, behind laser fences, so nothing from the blue side can reach them.' },
    { who: 'VESTA', text: 'The pods were made on my side, from the same glass as my lasers. My light cannot pass through them.' },
    { who: 'ECHO', text: "And on my side those fences are solid walls. So that's that! Nobody in, nobody out. Very tidy." },
  ],
  legend: {
    Z: { t: 'exit', bonus: 'b6' }, // cracked panel: the way into a bonus room
    W: { t: 'term', who: 'CREW', text: 'Two spares left in cold storage. If the lift on the far side still works, they can be sent down to the backup core. Mind the fences. - Maintenance' },
    k: { t: 'crate', pod: true, crew: 1 },
    O: { t: 'lift' },
    L: { t: 'emitter', dir: 'd' },
  },
  map: [
    '########################################################',
    '#                                                      #',
    '#                                                      #',
    '#                                                      #',
    '#                                                      #',
    '#                                                      #',
    '#                                                      #',
    '#                                                      #',
    '#  Z                                                   #',
    '##############L#########   #####L##                    #',
    '#                                   bb                 #',
    '#                                                      #',
    '#                                      bbb             #',
    '# @    k  W         k                 O             E  #',
    '########################################################',
    '########################################################',
    '########################################################',
  ],
});

// ---------------------------------------------------------------- 18
L({
  title: 'DEAD WEIGHT', startLayer: E, amberLimit: 200, vestaFade: true, flicker: { on: 150, off: 90 },
  intro: [
    { who: 'ECHO', text: "Oh look, a button. And a door. And nothing heavy anywhere. Except... well. You know what's heavy, Ren." },
    { who: 'VESTA', text: "Ren, there's someone asleep in that pod. If it stays on the button, it stays up here, and it fades with my side." },
    { who: 'ECHO', text: "Or you could climb over the top, carrying them, while I pull on you the whole way. That sounds tiring. I'd use the button." },
  ],
  legend: {
    W: { t: 'term', who: 'VESTA', text: "Whatever you chose back there, Ren, you chose it. That's more than the copy will ever let anyone do." },
    k: { t: 'crate', pod: true, crew: 1 },
    p: { t: 'plate', layer: P, id: 'p1' },
    D: { t: 'door', open: 'p1' },
    O: { t: 'lift' },
  },
  map: [
    '################################################',
    '#                                              #',
    '#                                              #',
    '#                                              #',
    '#                                              #',
    '#                                              #',
    '#                                              #',
    '#                           #                  #',
    '#                   ff  ##  #                  #',
    '#                           #                  #',
    '#               ##          #                  #',
    '#                           D                  #',
    '#           ###             D                  #',
    '# @  k   p                  D      O    W   E  #',
    '################################################',
    '################################################',
    '################################################',
  ],
});

// ---------------------------------------------------------------- 19
L({
  title: 'BACKUP CORE', startLayer: E, amberLimit: 200, vestaFade: true,
  intro: [
    { who: 'VESTA', text: 'The backup core is at the bottom of this shaft. Every floor down here belongs to one side or the other. So do the spikes.' },
    { who: 'ECHO', text: "Falling is the fun part! Go on, Ren. I'll be waiting at the bottom." },
    { who: 'VESTA', text: "...Waiting? Ren, be careful. I can't see what's down there any more." },
  ],
  legend: {
    C: { t: 'exit', layer: P, core: true },
  },
  labels: [
    { x: 19, y: 26, text: 'BACKUP CORE', from: 'l' },
  ],
  map: [
    '######################',
    '#                    #',
    '# @                  #',
    '#####                #',
    '#                    #',
    '#                    #',
    '#                    #',
    '#aaaaaaaaaaaaaaaaaaaa#',
    '#                    #',
    '#                    #',
    '#                    #',
    '#yyyyyyyy            #',
    '#bbbbbbbbbbbbbbbbbbbb#',
    '#                    #',
    '#                    #',
    '#                    #',
    '#           xxxxxxxxx#',
    '#aaaaaaaaaaaaaaaaaaaa#',
    '#                    #',
    '#                    #',
    '#                    #',
    '#yyyyy               #',
    '#bbbbbbbbbbbbbbbbbbbb#',
    '#                    #',
    '#                    #',
    '#                    #',
    '#                    #',
    '#xxxxxxxxxxxx      C #',
    '######################',
    '######################',
    '######################',
  ],
});
