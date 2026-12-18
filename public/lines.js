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
    wiseguy: {
      hello: "Ayyy, {kid}! It's me, TT. How you doin'?",
      helloBubble: "Ayyy! It's TT!",
      letsPick: "We gotta pick ya lunch for {when}. Capisce?",
      schoolIs: 'School lunch {when}? They got',
      wantIt: 'You want it, or what?',
      yesSchool: 'Beautiful. Just beautiful.',
      packIt: 'Fuhgeddaboudit. We pack our own.',
      packBubble: 'We pack our own!',
      mainQ: "So what are we havin' for lunch?",
      fruitQ: 'Pick a fruit. Gotta eat healthy, kid.',
      treatQ: "You want a little somethin' sweet?",
      snackQ: 'Now the snack. This is important.',
      noThanks: 'Your call, boss.',
      pickOne: 'Ay, pick one already!',
      sendNudge: 'Hit Send It, kid.',
      orderIntro: "Alright, here's the order.",
      tapSend: 'Now hit Send It. Go ahead.',
      yummy: "Lookin' good!",
      done1: "Order's in. Nice work, {kid}.",
      done2: 'TT is tellin\' Mom and Dad. He knows a guy.',
      doneBye: 'See ya at lunch, kid.',
      doneBubble: 'Bellissimo!',
      oops: 'We got a problem here. Go get Mom or Dad.',
      yum: ["Now that's a good pick!", 'Mamma mia!', "Ooh, that's the good stuff.", 'Atta girl!', 'Bellissimo!'],
      giggle: ['Hey! Watch the fur!', 'Ayyy, that tickles!', "Who's the boss? You're the boss!", "Rawr. That's tiger for capisce."],
    },
  };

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

  const api = { LINES, WHENS, fill, fixedPhrases };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TTLINES = api;
})(this);
