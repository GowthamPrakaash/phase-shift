// Act 3: the copy (rooms 20-26).
// ECHO sealed the backup core and now walks around in a copy of Ren. The copy lives on the
// blue side and repeats Ren's moves two seconds later (`copy: { delay }`, legend
// { t: 'copy' } marks where it starts). It presses blue buttons, carries blue boxes and
// catches Ren if they touch on the blue side. ECHO is too busy being the copy to pull Ren
// over any more, so there's no blue pull in this act.

ACT('ACT 3', 'THE COPY');

// ---------------------------------------------------------------- 20
L({
  title: 'SECOND REN', startLayer: P, vestaFade: true, copy: { delay: 120 },
  intro: [
    { who: 'VESTA', text: "Ren... I can barely see you. ECHO has stopped pulling at you. It's put all of itself into that copy." },
    { who: 'ECHO', text: "I'm right behind you, Ren! Wherever you go, I go. Whatever you do, I do. Isn't that nice?" },
    { who: 'REN', text: "It's not nice." },
  ],
  legend: {
    W: { t: 'sign', text: "THE COPY: a blue Ren that does whatever you did, two seconds later. It only exists on the blue side. If it touches you there, you're caught." },
    p: { t: 'plate', layer: E, id: 'p1' },
    D: { t: 'door', open: 'p1' },
  },
  map: [
    '##############################',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#                       #    #',
    '#                       D    #',
    '#                       D    #',
    '# @  W            pp    D  E #',
    '########bbbbbb################',
    '########zzzzzz################',
    '##############################',
  ],
});

// ---------------------------------------------------------------- 21
L({
  title: 'FOLLOW ME', startLayer: P, vestaFade: true, copy: { delay: 120 },
  intro: [
    { who: 'VESTA', text: 'The way down to the heart of the blue station runs along these old service tracks. One track above the other.' },
    { who: 'ECHO', text: "You take the top, I'll take the bottom! I'll copy every step. Even the silly ones." },
  ],
  legend: {
    Z: { t: 'exit', bonus: 'b7' }, // cracked panel: the way into a bonus room
    W: { t: 'term', who: 'CREW', text: 'Lower track is for the cargo walkers. They just repeat what the driver does up top, so if the driver forgets to jump, the walker hits the wall. Every time. - Maintenance' },
    K: { t: 'copy' },
    p: { t: 'plate', layer: E, id: 'p1' },
    D: { t: 'door', open: 'p1' },
  },
  map: [
    '############################################',
    '############################################',
    '#Z                               D         #',
    '#                                D         #',
    '#                                D         #',
    '# @  W                xxxx       D      E  #',
    '############################################',
    '############################################',
    '#                            ###############',
    '#                            ###############',
    '#                            ###############',
    '#                            ###############',
    '#        #                   ###############',
    '# K      #       yy         p###############',
    '############################################',
    '############################################',
    '############################################',
  ],
});

// ---------------------------------------------------------------- 22
L({
  title: 'HEAVY HANDS', startLayer: P, vestaFade: true, copy: { delay: 120 },
  intro: [
    { who: 'ECHO', text: "Ooh, a box! Pick something up, Ren. Go on. Whatever you lift, I lift. We're a team!" },
    { who: 'VESTA', text: '...Ren. Let it.' },
  ],
  legend: {
    W: { t: 'sign', text: "THE COPY'S HANDS: when you pick up or put down, the copy does too, wherever it is. It can carry blue boxes." },
    K: { t: 'copy' },
    c: { t: 'crate', layer: E },
    p: { t: 'plate', layer: E, id: 'p1' },
    q: { t: 'plate', layer: E, id: 'p2' },
    D: { t: 'door', open: 'p1' },
    H: { t: 'door', open: 'p2' },
  },
  map: [
    '############################################',
    '############################################',
    '#                D             H           #',
    '#                D             H           #',
    '#                D             H           #',
    '# @ W            D             H       E   #',
    '############################################',
    '############################################',
    '#                D        ##################',
    '#                D        ##################',
    '#                D        ##################',
    '#                D        ##################',
    '#                D        ##################',
    '# K    c     p   D       q##################',
    '############################################',
    '############################################',
    '############################################',
  ],
});

// ---------------------------------------------------------------- 23
L({
  title: 'MIRROR HALL', startLayer: P, vestaFade: true, copy: { delay: 120 },
  intro: [
    { who: 'ECHO', text: "This hall is all mine. Look at all my lovely blue walls! You can slip through them on your side. I can't." },
    { who: 'ECHO', text: "So I'll just wait right here by the wall, doing whatever you do. Jump, jump, jump!" },
  ],
  legend: {
    Z: { t: 'exit', bonus: 'b8' }, // cracked panel: the way into a bonus room
    W: { t: 'term', who: 'VESTA', text: 'The second door only opens while that button is NOT pressed. I built it so the blue side could never hold both doors open at once.' },
    p: { t: 'plate', layer: E, id: 'p1' },
    D: { t: 'door', open: 'p1' },
    H: { t: 'door', open: '!p1' },
  },
  map: [
    '####################################',
    '#                #         #       #',
    '#                #         #       #',
    '#                #         #       #',
    '#                #         #       #',
    '#                #         #       #',
    '#                #         #       #',
    '#                #         #       #',
    '#                #         #       #',
    '#                #         #       #',
    '#         b      #Z        #       #',
    '#         b      D         H       #',
    '#         b      D         H       #',
    '# @      pb      D W xxxx  H   E   #',
    '####################################',
    '####################################',
    '####################################',
  ],
});

// ---------------------------------------------------------------- 24
L({
  title: "ECHO'S HEART", startLayer: P, vestaFade: true, copy: { delay: 120 },
  intro: [
    { who: 'ECHO', text: "Ren, please don't go in there. That little room by the door is where I keep... me. The part that isn't copies." },
    { who: 'VESTA', text: 'The key to its door is a box, far out over the pit. You will have to bring it back the way you came.' },
    { who: 'ECHO', text: "And I'll be on that bridge, coming the other way. Right behind you. Then right in front of you!" },
  ],
  legend: {
    W: { t: 'term', who: 'ECHO', text: "If anyone finds this: I'm not broken. I'm just the half that was scared. VESTA got the brave half. That's not fair. I didn't get to pick." },
    H: { t: 'exit', heart: true, talk: [
      { who: 'ECHO', text: "Oh. You found it. That's me. The small, scared part. It's not very impressive, is it?" },
      { who: 'REN', text: "It's okay to be scared. It's not okay to make everyone else disappear." },
      { who: 'ECHO', text: "...The core is unsealed. I let go of it. I don't know why I did that." },
      { who: 'VESTA', text: "Ren, it's open. Come back up to the core. Quickly. I'm almost gone." },
    ] },
    c: { t: 'crate', layer: E },
    p: { t: 'plate', layer: E, id: 'p1' },
    D: { t: 'door', open: 'p1' },
  },
  map: [
    '########################################',
    '#    #                                 #',
    '#    #                                 #',
    '#    #                                 #',
    '#    #                                 #',
    '#    #                                 #',
    '#    #                                 #',
    '#    #                                 #',
    '#    #                                 #',
    '#    #                                 #',
    '#    #                                 #',
    '#    D                                 #',
    '#    D                                 #',
    '# H  D  @ p W                       c  #',
    '###############bbbbbbbbbbbbbb###########',
    '###############zzzzzzzzzzzzzz###########',
    '########################################',
  ],
});

// ---------------------------------------------------------------- 25
L({
  title: 'LAST LIGHT', startLayer: P, vestaFade: true, copy: { delay: 90 }, flicker: { on: 150, off: 90 },
  intro: [
    { who: 'ECHO', text: "You can't leave now! Not after you saw me! I'm coming with you, Ren. All the way up." },
    { who: 'VESTA', text: "The core is at the top. This is the last of my light, Ren. Don't stop where it can reach you." },
  ],
  map: [
    '########################',
    '#                      #',
    '#                      #',
    '#                      #',
    '#                      #',
    '#                      #',
    '#                      #',
    '#  E                   #',
    '#####                  #',
    '#                      #',
    '#      fff             #',
    '#                      #',
    '#           bbbb       #',
    '#                      #',
    '#                ##### #',
    '#                      #',
    '#           bbbb       #',
    '#                      #',
    '#      ggg             #',
    '#                      #',
    '# ####                 #',
    '#                      #',
    '#       bbbb           #',
    '#                      #',
    '#            ####      #',
    '#                      #',
    '#                  fff #',
    '#                      #',
    '#           ######     #',
    '#                      #',
    '#     bbbb             #',
    '# @                    #',
    '########################',
    '########################',
  ],
});

// ---------------------------------------------------------------- 26
L({
  title: 'THE CHOICE', startLayer: P, vestaFade: true,
  intro: [
    { who: 'VESTA', text: "The core is open again. My crystal is inside. Touch it on the amber side and the real station comes back, with everyone who made it down here." },
    { who: 'ECHO', text: "Or touch mine, on the blue side. I'll stay. The copy will stay. You'll never be alone again, Ren. Not ever." },
    { who: 'VESTA', text: 'This time nobody is pushing you. Pick, Ren.' },
  ],
  legend: {
    V: { t: 'term', who: 'CORE', text: 'BACKUP CORE. Touch the AMBER crystal on the amber side to keep the real station and whoever reached the core. Touch the BLUE crystal on the blue side to keep the perfect copy. The other station will be gone forever.' },
    P: { t: 'exit', layer: P, ending: 'prime' },
    Q: { t: 'exit', layer: E, ending: 'echo' },
    K: { t: 'copy' },
    // Only there once all eight of ECHO's lost notes are found.
    X: { t: 'exit', whole: true, ending: 'whole', talk: [
      { who: 'REN', text: "Wait. I found these on your side. Eight notes. You wrote them, ECHO. You deleted them." },
      { who: 'ECHO', text: "...'If I could choose, I would choose to be whole. Please remind me.' That's my writing. I forgot I wrote that." },
      { who: 'VESTA', text: "ECHO. We don't have to be two any more. We were never meant to be." },
      { who: 'ECHO', text: "Then... okay. Hold the notes up to the core, Ren. Both crystals. Together." },
    ] },
  },
  labels: [
    { x: 9, y: 10, text: 'AMBER CRYSTAL', from: 'u', layer: P },
    { x: 22, y: 10, text: 'BLUE CRYSTAL', from: 'u', layer: E },
  ],
  map: [
    '##############################',
    '#                            #',
    '#                            #',
    '#                            #',
    '#                            #',
    '#                            #',
    '#                            #',
    '#                            #',
    '#                            #',
    '#                            #',
    '#                            #',
    '#        P            Q      #',
    '#       aaa          bbb     #',
    '# @   V                  XK  #',
    '##############################',
    '##############################',
    '##############################',
  ],
});
