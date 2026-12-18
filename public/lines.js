// Everything TT says, in his regular voice and in "wiseguy mode".
// Shared by the kiosk (what to say) and the server (the only phrases it will send to ElevenLabs,
// so nobody can spend our voice credits on arbitrary text).
// {kid} = Maddie's name, {when} = "tomorrow" or a weekday.
(function (root) {
  const LINES = {
    normal: {
      hello: "Hi {kid}! It's me, TT!",
      helloBubble: "Hi! I'm TT!",
      letsPick: "Let's pick your lunch for {when}!",
      schoolIs: 'School lunch {when} is',
      wantIt: 'Do you want it?',
      yesSchool: 'Yum! Roar-some!',
      packIt: "Okay, let's pack your lunch!",
      packBubble: 'Pack it!',
      togoQ: 'Okay! Want an On the Go lunch instead?',
      togoBubble: 'On the Go?',
      mainQ: 'What do you want for lunch?',
      fruitQ: 'Pick a fruit!',
      treatQ: 'Do you want a little treat?',
      snackQ: 'Now pick a snack!',
      noThanks: 'Okay!',
      pickOne: 'Pick one!',
      sendNudge: 'Tap Send it!',
      orderIntro: "Here's your order!",
      tapSend: 'Tap Send it!',
      yummy: 'Yummy!',
      done1: 'Order placed! Great job, {kid}!',
      done2: 'TT is telling Mom and Dad!',
      doneBye: 'Roar! See you at lunch!',
      doneBubble: 'Roar-some!',
      oops: "Uh oh, it didn't send. Ask Mom or Dad for help!",
      yum: ['Yum!', 'Great pick!', 'Ooh, tasty!', 'Roar-some!', 'Good choice!', 'My favorite!'],
      giggle: ['Hee hee! That tickles!', 'Roar!', 'I love lunch!', "Rawr! I'm a tiger!", 'High five!'],
    },
    // Most entries are lists: TT picks one at random each time, so he doesn't repeat himself.
    wiseguy: {
      hello: ["Ayyy, {kid}! It's me, TT. How you doin'?", "Hey, {kid}! C'mere, sit down. It's your pal TT.", '{kid}! There she is! The boss is here!',
        'Ayyy, {kid}! You bring any gabagool?'],
      helloBubble: "Ayyy! It's TT!",
      letsPick: ['We gotta pick ya lunch for {when}. Capisce?', "Alright. Let's talk lunch for {when}.", "Let's make some decisions about {when}."],
      schoolIs: 'School lunch {when}? They got',
      wantIt: ['You want it, or what?', 'So whaddya think? You want it?', 'Yes or no, kid. Your call.'],
      yesSchool: ['Beautiful. Just beautiful.', "Done deal. I'll make the call.", "Now that's a smart girl.",
        "Good choice. The lunch lady's a friend of ours."],
      packIt: ['Fuhgeddaboudit. We pack our own.', "No problem. We'll handle it ourselves.", 'Say no more. We pack a lunch.',
        'We make our own lunch. Nobody tells this family what to eat.'],
      packBubble: 'We pack our own!',
      togoQ: ["No? Okay. How about somethin' to go?", "Alright, the to-go menu. Take a look.", "Fine. We got other options. Grab and go."],
      togoBubble: "Somethin' to go?",
      mainQ: ["So what are we havin' for lunch?", "Alright, what's it gonna be?", "Lunch. Pick somethin' good.",
        "No gabagool on the menu? Fine. What're we havin'?"],
      fruitQ: ['Pick a fruit. Gotta eat healthy, kid.', 'Now a fruit. Your muddah would want this.', "Fruit time. Don't gimme that look.",
        "Eat your fruit, or I'm callin' my cousin Vinny. He's a tiger too."],
      treatQ: ["You want a little somethin' sweet?", "A little treat? I won't tell nobody.", 'Dessert. Just between us.',
        'This treat stays between you, me, and the lunchbox.'],
      snackQ: ['Now the snack. This is important.', 'Last thing, the snack. Choose wisely.', 'Snack time. This is serious business.',
        "I'm gonna make you a snack offer you can't refuse."],
      noThanks: ['Your call, boss.', 'Respect.', 'Okay, okay. No treat.'],
      pickOne: ['Ay, pick one already!', "I'm gettin' old over here!", "Take your time. Actually, don't.",
        "Don't make me count to three. One. Two. Ah, I can't stay mad at you.", "Pick one, or I'm gonna have to tickle ya. Capisce?"],
      sendNudge: ['Hit Send It, kid.', "Whaddya waitin' for? Hit Send It."],
      orderIntro: ["Alright, here's the order.", "Let's go over the order."],
      tapSend: ['Now hit Send It. Go ahead.', 'Looks good. Send it.', "Send it in. The family's waitin'."],
      yummy: ["Lookin' good!", 'Very nice.'],
      done1: ["Order's in. Nice work, {kid}.", 'It is done. You did good, {kid}.'],
      done2: "TT is tellin' Mom and Dad. He knows a guy.",
      doneBye: ['See ya at lunch, kid.', 'Now go eat your dinner. Mangia!', 'Go eat your dinner. Save me some gabagool.'],
      doneBubble: 'Bellissimo!',
      oops: 'We got a problem here. Go get Mom or Dad.',
      yum: ["Now that's a good pick!", 'Mamma mia!', "Ooh, that's the good stuff.", 'Atta girl!', 'Bellissimo!',
        "That's a classic.", 'You got taste, kid.', 'Molto bene!', "Now we're talkin'.", 'Fuhgeddaboudit, that one is perfect.',
        'Ooh. Almost as good as gabagool.', 'Nice lunch. Be a shame if somebody ate it. That somebody is me.'],
      giggle: ['Hey! Watch the fur!', 'Ayyy, that tickles!', "Who's the boss? You're the boss!", "Rawr. That's tiger for capisce.",
        "Easy, easy. I'm a delicate guy.", 'Watch the stripes!', "Ayyy, I'm workin' here!", "That's my good side.",
        "Nobody touches the tiger. Except you. You're family.", 'Gabagool!',
        "You tickle me again, you're sleepin' with the fishes. The goldfish crackers!"],
    },
  };

  // How TT should *say* tricky words. The screen keeps the normal spelling; only the text sent to
  // ElevenLabs changes. Respellings are per mode because each voice trips on different words.
  const PRONOUNCE = {
    normal: [],
    wiseguy: [
      [/fuhgeddaboudit/gi, 'forget about it'],   // Greg's pick (#4); the slang spelling came out "aboot"
      [/beautiful/gi, 'beeyoo-tee-ful'],       // Greg's pick (#4)
    ],
  };
  function spoken(text, mode) {
    let out = text;
    for (const [re, say] of PRONOUNCE[mode] || []) out = out.replace(re, m => (m[0] === m[0].toUpperCase() ? say[0].toUpperCase() + say.slice(1) : say));
    return out;
  }

  const WHENS = ['tomorrow', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const fill = (s, v) => s.replace(/\{kid\}/g, v.kid || 'Maddie').replace(/\{when\}/g, v.when || 'tomorrow');

  // Every fixed phrase TT can say in a mode (templates expanded for each possible day).
  function fixedPhrases(mode, kid) {
    const out = new Set();
    for (const v of Object.values(LINES[mode])) {
      for (const s of [].concat(v)) {
        if (s.includes('{when}')) WHENS.forEach(when => out.add(fill(s, { kid, when })));
        else out.add(fill(s, { kid }));
      }
    }
    return out;
  }

  const api = { LINES, WHENS, fill, fixedPhrases, spoken };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TTLINES = api;
})(this);
