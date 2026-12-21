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
      allSet: 'Your lunch for {when} is all set!',
      allSetBubble: 'All packed!',
      playQ: 'Want to play a game and earn stars?',
      playDone: 'Great playing, {kid}!',
      playMore: 'Want to play again?',
      stickerUsed: "That one's already on your lunchbox!",
      oops: "Uh oh, it didn't send. Ask Mom or Dad for help!",
      yum: ['Yum!', 'Great pick!', 'Ooh, tasty!', 'Roar-some!', 'Good choice!', 'My favorite!'],
      giggle: ['Hee hee! That tickles!', 'Roar!', 'I love lunch!', "Rawr! I'm a tiger!", 'High five!'],
      // Reading challenges
      todayWord: ["Reading time! Find today's word:", "Here's today's word. Can you find it?"],
      findWord: ['Can you find this word?', 'Find this word!', 'Where is this word?'],
      findFood: 'Which one says',
      matchQ: 'Drag each word to its picture!',
      sentenceQ: 'Two words are missing! Listen, then drag them into the blanks.',
      readIt: "Let's read it together!",
      right: ['You got it!', 'Great reading!', 'Yes! You read it!', 'Super reader!', 'Roar-some reading!'],
      tryAgain: ['Oops! Try again.', 'Almost! Try another one.', 'Not that one. Try again!'],
      hintLook: 'Look for the shiny one!',
      matchDone: 'You matched them all!',
      newStar: ['You earned a star!', 'A new star for your word book!'],
      myWords: 'Look at all your words! Tap one to hear it.',
      lunchboxQ: 'Decorate your lunchbox! Drag the stickers onto it.',
      stickerNew: 'Three stars! You unlocked a new sticker for your lunchbox!',
      stickerSparkly: 'Whoa! Three stars! You unlocked a special sparkly sticker! Look at it twinkle!',
      // Math challenges
      countQ: ["Let's count! How many do you see?", 'How many are there? Count them!'],
      countFind: 'So how many are there? Drag the number!',
      mathRight: ['You got it!', 'Great counting!', 'Number whiz!', 'Smart cookie!', 'Roar-some!'],
      mathStar: ['You earned a number star!', 'A new star for your numbers!'],
      ttEats: ['Chomp chomp!', 'Nom nom nom!', 'Yum! Chomp!'],
      // Kid picker and the preschool games
      whoQ: "Who's playing? Tap your picture!",
      letsPlay: "Let's play a game!",
      pkFood: 'Can you find this food?',
      pkCount: ["Let's count! Tap each one.", 'Count with me! Tap each one.'],
      pkMore: 'Which one has more?',
      pkRight: ['You got it!', 'Yes! You found it!', 'Yay! Good job!', 'Roar-some!', 'You did it!'],
      pkStar: ['You earned a star!', 'Yay! A new star!'],
      myLetters: 'Look at all your letters! Tap one to hear it.',
    },
    // Most entries are lists: TT picks one at random each time, so he doesn't repeat himself.
    wiseguy: {
      hello: ["Ayyy, {kid}! It's me, TT. How you doin'?", "Hey, {kid}! C'mere, sit down. It's your pal TT.", '{kid}! There she is! The boss is here!',
        'Ayyy, {kid}! You bring any gabagool?'],
      helloBubble: "Ayyy! It's TT!",
      letsPick: ['We gotta pick ya lunch for {when}. Capisce?', "Alright. Let's talk lunch for {when}.", "Let's make some decisions about {when}.",
        'As far back as I can remember, I always wanted to pick lunches.'],
      schoolIs: 'School lunch {when}? They got',
      wantIt: ['You want it, or what?', 'So whaddya think? You want it?', 'Yes or no, kid. Your call.'],
      yesSchool: ['Beautiful. Just beautiful.', "Done deal. I'll make the call.", "Now that's a smart girl.",
        "Good choice. The lunch lady's a friend of ours."],
      packIt: ['Fuhgeddaboudit. We pack our own.', "No problem. We'll handle it ourselves.", 'Say no more. We pack a lunch.',
        'We make our own lunch. Nobody tells this family what to eat.',
        "Go home and get your lunchbox. We're packin'."],
      packBubble: 'We pack our own!',
      togoQ: ["No? Okay. How about somethin' to go?", "Alright, the to-go menu. Take a look.", "Fine. We got other options. Grab and go."],
      togoBubble: "Somethin' to go?",
      mainQ: ["So what are we havin' for lunch?", "Alright, what's it gonna be?", "Lunch. Pick somethin' good.",
        "No gabagool on the menu? Fine. What're we havin'?"],
      fruitQ: ['Pick a fruit. Gotta eat healthy, kid.', 'Now a fruit. Your muddah would want this.', "Fruit time. Don't gimme that look.",
        "Eat your fruit, or I'm callin' my cousin Vinny. He's a tiger too."],
      treatQ: ["You want a little somethin' sweet?", "A little treat? I won't tell nobody.", 'Dessert. Just between us.',
        'This treat stays between you, me, and the lunchbox.',
        "You want me to keep this treat a secret? It's gonna cost ya. One cookie. Actually, make it two.", 'Never go against the family. Especially about dessert.'],
      snackQ: ['Now the snack. This is important.', 'Last thing, the snack. Choose wisely.', 'Snack time. This is serious business.',
        "I'm gonna make you a snack offer you can't refuse.",
        'Keep your friends close, and your snacks closer.', "Don't get attached to any snack you're not willing to eat in thirty seconds flat."],
      noThanks: ['Your call, boss.', 'Respect.', 'Okay, okay. No treat.',
        "It's not personal. It's strictly business."],
      pickOne: ['Ay, pick one already!', "I'm gettin' old over here!", "Take your time. Actually, don't.",
        "Don't make me count to three. One. Two. Ah, I can't stay mad at you.", "Pick one, or I'm gonna have to tickle ya. Capisce?",
        'Just when I thought we were done, you pull me back in! Pick one!'],
      sendNudge: ['Hit Send It, kid.', "Whaddya waitin' for? Hit Send It."],
      orderIntro: ["Alright, here's the order.", "Let's go over the order."],
      tapSend: ['Now hit Send It. Go ahead.', 'Looks good. Send it.', "Send it in. The family's waitin'."],
      yummy: ["Lookin' good!", 'Very nice.'],
      done1: ["Order's in. Nice work, {kid}.", 'It is done. You did good, {kid}.'],
      done2: "TT is tellin' Mom and Dad. He knows a guy.",
      doneBye: ['See ya at lunch, kid.', 'Now go eat your dinner. Mangia!', 'Go eat your dinner. Save me some gabagool.',
        "Someday, and that day may never come, I'll ask you to share your snack."],
      doneBubble: 'Bellissimo!',
      allSet: ['Lunch for {when}? Already handled.', 'Your lunch for {when} is taken care of. Fuhgeddaboudit.'],
      allSetBubble: "It's handled.",
      playQ: ['You wanna play a little game? For stars?', 'Wanna earn some stars? Let me see what you got.'],
      playDone: ['Nice work, {kid}. Very nice.', "That's how it's done, {kid}."],
      playMore: 'Another round?',
      stickerUsed: "That one's already on there, kid.",
      oops: 'We got a problem here. Go get Mom or Dad.',
      yum: ["Now that's a good pick!", 'Mamma mia!', "Ooh, that's the good stuff.", 'Atta girl!', 'Bellissimo!',
        "That's a classic.", 'You got taste, kid.', 'Molto bene!', "Now we're talkin'.", 'Fuhgeddaboudit, that one is perfect.',
        'Ooh. Almost as good as gabagool.', 'Nice lunch. Be a shame if somebody ate it. That somebody is me.',
        'Leave the broccoli. Take the cannoli. Eh, this works too.', "You're not gonna believe this. Sixteen crackers in one bite. The guy was an interior decorator.", 'Badda bing, badda boom. Lunch is handled.'],
      giggle: ['Hey! Watch the fur!', 'Ayyy, that tickles!', "Who's the boss? You're the boss!", "Rawr. That's tiger for capisce.",
        "Easy, easy. I'm a delicate guy.", 'Watch the stripes!', "Ayyy, I'm workin' here!", "That's my good side.",
        "Nobody touches the tiger. Except you. You're family.", 'Gabagool!',
        "You tickle me again, you're sleepin' with the fishes. The goldfish crackers!",
        'Funny how? Funny like a clown? I amuse you? Okay, I amuse you.', 'Say hello to my little friend! It is a goldfish cracker.', 'Never rat on your friends. And never talk with your mouth full.'],
      // Reading challenges
      todayWord: ["Reading time. Find today's word:", "School's in session. Find me today's word:"],
      findWord: ['Find me this word.', 'Point to this word. Go ahead.', "Where's this word hidin'?"],
      findFood: 'Which one says',
      matchQ: ['Drag the words to the pictures. Like a detective.', "Every word goes with a picture. Drag 'em over."],
      sentenceQ: ["Somebody took two words. Listen up, then drag 'em back.", "Two words went missin'. Drag 'em back in, kid."],
      readIt: ['Now read it with me.', "Let's hear it. Read it with me."],
      right: ['Atta girl! You can read!', "Now that's reading!", 'You read that like a pro.', 'Smart cookie!', "Ayyy! That's the one!",
        'Badda bing, badda book! You read it!'],
      tryAgain: ['Eh, not that one. Try again.', "Nah, that ain't it. Try again.", 'Close, but no gabagool. Try again.'],
      hintLook: 'Psst. Look at the shiny one.',
      matchDone: ['All matched up. Very nice.', "Every one matched. You're good at this."],
      newStar: ['You earned a star, kid!', "A gold star! Don't let it go to your head."],
      myWords: ["Look at all these words. You're a big shot now.", 'Your word collection. Very impressive. Tap one.'],
      lunchboxQ: ["Your lunchbox. Make it look good, kid. Drag the stickers on.", 'Every boss needs a nice lunchbox. Drag some stickers on there.'],
      stickerNew: ['Three stars! You got yourself a new sticker. Go decorate that lunchbox.', "Three stars! That's a new sticker for the lunchbox. You earned it."],
      stickerSparkly: ["Madonna mia! A sparkly sticker! That's the good stuff, kid. Only for the family.", 'Three stars! You got a sparkly one. Now that is a sticker with class.'],
      countQ: ["Let's count the goods. How many we got?", 'How many we got here? Count em up.'],
      countFind: ['So how many we got? Drag the number.', "Alright, how many? Drag the number over."],
      mathRight: ['Ayyy, you can count!', "That's the number. Very good.", 'Smart cookie!', "Nobody's foolin' you with numbers.", 'Numbers? You got a head for business.'],
      mathStar: ['A number star, kid! Nice.', "Another star. You're good with numbers."],
      ttEats: ["I'm takin' a few. Consider it a tax.", 'Chomp. Business is business.', 'Nothin personal. I was hungry.'],
      whoQ: ["Who we got here? Tap your picture.", "Alright, who's playin'? Tap your picture."],
      letsPlay: ["C'mon, let's play a game.", "Let's play. I got all day."],
      pkFood: 'Find me this one.',
      pkCount: ["Let's count the goods. Tap each one.", 'Count with me, kid. Tap each one.'],
      pkMore: 'Which one has more?',
      pkRight: ['Atta girl!', "That's the one!", 'Beautiful. Just beautiful.', 'Smart cookie!'],
      pkStar: ['You earned a star, kid!', 'Ayyy, a new star!'],
      myLetters: 'Look at all these letters. Tap one, kid.',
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
  // Single trick words said the way kindergarten teaches them ("a" is the "uh" sound).
  // A lone "I" gets read as the Roman numeral ("one"), so it is sent as "eye".
  const WORD_SAY = { a: 'uh', I: 'eye' };
  function spoken(text, mode) {
    if (WORD_SAY[text]) return WORD_SAY[text];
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

  // Maddie's kindergarten "trick words" (read and spell). Parents can replace the list in admin.
  const TRICK_WORDS = ['the', 'a', 'and', 'are', 'to', 'is', 'his', 'as', 'has', 'was', 'we', 'she', 'he', 'be', 'me', 'I',
    'you', 'they', 'or', 'for', 'of', 'have', 'from', 'by', 'my', 'do', 'one'];
  // Sentences she builds from word tiles: {cat} is lunch/fruit/treat/snack, {x} the food she picked.
  // Same in both modes so the voice clip is shared.
  const SENTENCES = ['My {cat} is {x}.', 'I have {x} for my {cat}.'];
  const CATS = { mains: 'lunch', fruits: 'fruit', treats: 'treat', snacks: 'snack' };
  const sentence = (tpl, cat, x) => tpl.replace('{cat}', cat).replace('{x}', x);
  // Every sentence TT might read back, for the server's allowlist and voice warm-up.
  function sentencePhrases(menu) {
    const out = new Set();
    for (const [list, cat] of Object.entries(CATS)) {
      out.add(cat);
      for (const i of menu[list] || []) if (i.name) SENTENCES.forEach(t => out.add(sentence(t, cat, i.name.trim())));
    }
    return out;
  }

  // Math challenges: TT says plain numbers (counting taps, answers) and full number-train questions,
  // recorded whole so they don't sound spliced together. Same text in both modes.
  const nextQ = (dir, n) => `What comes ${dir} ${n}?`;
  const addQ = (a, b) => `What is ${a} plus ${b}?`;
  const subQ = (kid, n, m) => `${kid || 'Maddie'} has ${n} snacks. TT eats ${m}. How many are left?`;
  function mathPhrases(kid) {
    const out = new Set();
    for (let a = 1; a <= 9; a++) for (let b = 1; a + b <= 10; b++) out.add(addQ(a, b));
    for (let n = 2; n <= 10; n++) for (let m = 1; m <= n; m++) out.add(subQ(kid, n, m));
    for (let n = 0; n <= 100; n++) out.add(String(n));
    for (let n = 1; n <= 98; n++) out.add(nextQ('after', n));
    for (let n = 2; n <= 99; n++) out.add(nextQ('before', n));
    return out;
  }

  // ---------- preschool ----------
  // Whole sentences rather than lone letters, so the voice always says the letter's name.
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  // Her own name's letters come first, then the rest of the alphabet.
  const letterOrder = name => [...new Set([...String(name || '').toUpperCase().replace(/[^A-Z]/g, ''), ...LETTERS])];
  const COLORS = { red: '#e23b3b', blue: '#2f7de1', yellow: '#ffd02e', green: '#2fa853', purple: '#8e4fd0', orange: '#ff8a1f' };
  const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart'];
  const MORE_MAX = 8;
  const findQ = x => `Find the ${x}!`;
  const letterQ = l => `Find the letter ${l}!`, letterIs = l => `The letter ${l}!`;
  const thatIs = x => `${x[0].toUpperCase()}${x.slice(1)}!`;
  const numberQ = n => `Find the number ${n}!`;
  const moreIs = (a, b) => `${a} is more than ${b}!`;
  function prekPhrases() {
    const out = new Set();
    for (const l of LETTERS) { out.add(letterQ(l)); out.add(letterIs(l)); }
    for (const c of Object.keys(COLORS)) { out.add(findQ(c + ' one')); out.add(thatIs(c)); for (const s of SHAPES) { out.add(findQ(`${c} ${s}`)); out.add(thatIs(`${c} ${s}`)); } }
    for (const s of SHAPES) { out.add(findQ(s)); out.add(thatIs(s)); }
    for (let n = 1; n <= 10; n++) { out.add(String(n)); out.add(numberQ(n)); }
    for (let a = 2; a <= MORE_MAX; a++) for (let b = 1; b < a; b++) out.add(moreIs(a, b));
    return out;
  }

  const api = { LETTERS, letterOrder, COLORS, SHAPES, MORE_MAX, findQ, letterQ, letterIs, thatIs, numberQ, moreIs, prekPhrases, LINES, WHENS, fill, fixedPhrases, spoken, TRICK_WORDS, SENTENCES, CATS, sentence, sentencePhrases, nextQ, addQ, subQ, mathPhrases };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TTLINES = api;
})(this);
