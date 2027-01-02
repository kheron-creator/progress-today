/* Progress Today Play: Live edition. Quiz packs (original content, UK context). Schema: see SPEC.md */
(function () {
  'use strict';
  var TUG = 'Team tug of war: tap as fast as you can!';

  window.PT_PACKS = [
    /* ---- Game night: phone-as-remote party games (no quiz knowledge needed) ---- */
    {
      id: 'game-night-party', title: 'Game Night: Party Remote',
      blurb: 'Your phone is the controller. Stop the clock, beat the buzzer, catch the colour.',
      topic: 'Game night', audience: 'Everyone', minutes: 12, calm: false,
      questions: [
        { type: 'clock', q: 'Stop the clock at exactly 5.00 seconds', target: 5, time: 25 },
        { type: 'react', q: 'Reaction buzz: tap the moment it says GO' },
        { type: 'catch', q: 'Colour catch: tap the INK colour, not the word', flashes: 5 },
        { type: 'count', q: 'Count it: how many dots flashed up?', min: 18, max: 45, time: 15 },
        { type: 'hold', q: 'Hold it: press and hold for exactly 3.00 seconds', target: 3, time: 20 },
        { type: 'rps', q: 'Rock, paper, scissors: best of 3' },
        { type: 'tug', q: 'Team tug of war: tap as fast as you can!', seconds: 10 },
        { type: 'react', q: 'Reaction buzz, round two: wait for GO' },
        { type: 'buzz', time: 20, q: 'Buzz in: name something in this room that is blue', answer: 'Anything blue the host can see!' },
        { type: 'clock', q: 'Final clock: stop at exactly 8.00 seconds', target: 8, time: 28 }
      ]
    },
    {
      id: 'stop-the-clock', title: 'Stop the Clock Championship',
      blurb: 'Six targets, no numbers on screen after 3 seconds. Whose body clock is best?',
      topic: 'Game night', audience: 'Everyone', minutes: 10, calm: false,
      questions: [
        { type: 'clock', q: 'Warm up: stop at 3.00 seconds', target: 3, time: 20 },
        { type: 'clock', q: 'Stop at 5.00 seconds', target: 5, time: 22 },
        { type: 'hold', q: 'Hold for exactly 2.00 seconds', target: 2, time: 18 },
        { type: 'clock', q: 'Stop at 7.00 seconds', target: 7, time: 26 },
        { type: 'clock', q: 'Tricky one: stop at 4.50 seconds', target: 4.5, time: 22 },
        { type: 'hold', q: 'Hold for exactly 5.00 seconds', target: 5, time: 22 },
        { type: 'clock', q: 'Stop at 6.50 seconds', target: 6.5, time: 25 },
        { type: 'clock', q: 'The big one: stop at 10.00 seconds', target: 10, time: 32 }
      ]
    },
    {
      id: 'head-to-head-arcade', title: 'Head to Head Arcade', mode: 'duel',
      blurb: 'Quick-fire 1 v 1 duels: reflexes, nerve and a bit of luck.',
      topic: 'Game night', audience: 'Everyone', minutes: 10, calm: false,
      questions: [
        { type: 'react', q: 'Duel: fastest to tap on GO' },
        { type: 'rps', q: 'Duel: rock, paper, scissors, best of 3' },
        { type: 'catch', q: 'Duel: catch the ink colour', flashes: 5 },
        { type: 'clock', q: 'Duel: stop closest to 4.00 seconds', target: 4, time: 20 },
        { type: 'react', q: 'Duel: reflex rematch' },
        { type: 'count', q: 'Duel: who counts closest?', min: 15, max: 40, time: 14 },
        { type: 'hold', q: 'Duel: hold for exactly 2.50 seconds', target: 2.5, time: 18 },
        { type: 'rps', q: 'Final duel: rock, paper, scissors' }
      ]
    },
    /* 1 ---------------------------------------------------------------- */
    {
      id: 'six-pillars-mentally',
      title: 'Six Pillars Challenge: Mentally',
      blurb: 'Clear the head, sharpen the mind and learn the tools that calm a busy brain.',
      topic: 'Wellbeing',
      audience: '16-19 and staff',
      minutes: 12,
      calm: false,
      questions: [
        { type: 'poll', time: 20, q: 'Rate your mind right now, 1 to 10. Where are you today?', options: ['1 to 3: foggy', '4 to 6: getting there', '7 to 8: steady', '9 to 10: sharp'] },
        { type: 'mc', time: 20, q: 'What is a "Mind Sweep"?', options: ['Writing every open loop out of your head onto paper', 'Meditating with your eyes closed', 'Deleting apps from your phone', 'Tidying your desk'], answer: 0, why: 'Getting every task and worry out of your head frees up thinking space. Once it is on paper, you can sort it.' },
        { type: 'tf', time: 15, q: 'Your brain is great at holding lots of to-dos at once without stress.', answer: false, why: 'Working memory is small. Unwritten to-dos keep nagging you, which is why writing them down feels like relief.' },
        { type: 'cloud', time: 30, q: 'One word: what clears your head fastest?' },
        { type: 'mc', time: 20, q: 'Which of these is a simple way to calm your body when stressed?', options: ['Breathe out for longer than you breathe in', 'Hold your breath as long as possible', 'Breathe very fast', 'Drink an energy drink'], answer: 0, why: 'A long, slow out-breath helps switch on the body\u2019s rest-and-relax system. Try in for 4, out for 6.' },
        { type: 'order', time: 30, q: 'Put the Mind Sweep routine in order.', items: ['Write every open loop down', 'Sort: do, plan, delegate or drop', 'Pick the one most important next step', 'Start it'], why: 'Dump, sort, choose, act. Clarity comes from choosing one next step, not from staring at the whole list.' },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'slider', time: 20, q: 'Roughly how many minutes of focused work can most people do before a short break helps?', min: 5, max: 90, answer: 25, tolerance: 10, why: 'The Pomodoro technique uses 25 minutes of focus, then a 5-minute break. Many people find 25 to 50 works well.' },
        { type: 'tf', time: 15, q: 'Noticing a thought is not the same as the thought being true.', answer: true, why: 'Thoughts are ideas, not facts. Saying "I notice I am thinking..." puts a little space between you and the worry.' },
        { type: 'buzz', time: 20, q: 'Buzz in: name the Progress Today list where you write down what you DID get done today.', answer: 'The Done List' },
        { type: 'poll', time: 20, q: 'Who would you talk to first if your mind felt heavy?', options: ['A friend', 'Family', 'A teacher or tutor', 'A helpline like Samaritans (116 123)'] }
      ]
    },

    /* 2 ---------------------------------------------------------------- */
    {
      id: 'six-pillars-emotionally',
      title: 'Six Pillars Challenge: Emotionally',
      blurb: 'Name it, feel it, handle it: a gentle game about feelings and resilience.',
      topic: 'PSHE: emotions',
      audience: 'KS3, KS4, 16-19',
      minutes: 12,
      calm: true,
      questions: [
        { type: 'cloud', time: 30, q: 'One word for how you feel right now.' },
        { type: 'tf', time: 15, q: 'Putting a feeling into words can help it feel a bit less intense.', answer: true, why: 'Naming a feeling ("I feel anxious") helps your brain process it. Name it to tame it.' },
        { type: 'mc', time: 20, q: 'Which is the best example of gratitude practice?', options: ['Writing three specific good things from today', 'Saying "I\u2019m fine" to everyone', 'Comparing your life with others online', 'Ignoring anything that went wrong'], answer: 0, why: 'Being specific matters. "My mate saved me a seat" works better than "friends". It trains you to spot the good.' },
        { type: 'poll', time: 20, q: 'When a day goes wrong, what helps you most?', options: ['Talking it through', 'Music or a walk', 'Time alone', 'Sleeping on it'] },
        { type: 'mc', time: 20, q: 'Your friend says "I\u2019m fine" but looks upset. What is a kind next step?', options: ['"You don\u2019t seem yourself. Want to talk?"', 'Tell them to cheer up', 'Ignore it completely', 'Tell everyone else they\u2019re upset'], answer: 0, why: 'A gentle, private check-in shows you care without pushing. Asking twice, kindly, often opens the door.' },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'order', time: 30, q: 'Put this "calm down" plan in a helpful order.', items: ['Notice the feeling', 'Pause and breathe', 'Name what you feel', 'Choose your response'], why: 'Pause before you respond. That small gap between feeling and action is where good choices happen.' },
        { type: 'tf', time: 15, q: 'Strong people never feel sad or worried.', answer: false, why: 'Everyone feels every emotion. Strength is how you respond and asking for help when you need it.' },
        { type: 'mc', time: 20, q: 'Which UK service can young people contact free, any time, on 0800 1111?', options: ['Childline', 'NHS 111', 'Citizens Advice', 'DVLA'], answer: 0, why: 'Childline is free and confidential for under-19s, by phone or online. You don\u2019t need a "big" reason to call.' },
        { type: 'tf', time: 15, q: 'In the UK you can text SHOUT to 85258 for free, confidential support, any time of day or night.', answer: true, why: 'Shout is a free 24/7 text service. Texting can feel easier than talking, and trained volunteers reply.' },
        { type: 'cloud', time: 30, q: 'One word: what does a good friend do when you are down?' },
        { type: 'slider', time: 20, q: 'Score out of 10: how calm and settled do you feel after this game?', min: 1, max: 10 }
      ]
    },

    /* 3 ---------------------------------------------------------------- */
    {
      id: 'six-pillars-professionally',
      title: 'Six Pillars Challenge: Professionally',
      blurb: 'Focus, priorities and careers: play smarter with Eisenhower, Pomodoro and more.',
      topic: 'Careers and productivity',
      audience: 'KS4, 16-19, staff',
      minutes: 14,
      calm: false,
      questions: [
        { type: 'mc', time: 20, q: 'In the Eisenhower Matrix, which box should you DO first?', options: ['Urgent and important', 'Not urgent but important', 'Urgent but not important', 'Neither urgent nor important'], answer: 0, why: 'Urgent and important tasks get done now. The not urgent but important box is where long-term growth lives.' },
        { type: 'mc', time: 20, q: 'Revising for an exam in six weeks is usually...', options: ['Important but not urgent yet', 'Urgent but not important', 'Neither', 'Something to delete'], answer: 0, why: 'Schedule it now, before it becomes urgent. Working in this box means fewer last-minute panics.' },
        { type: 'tf', time: 15, q: 'A Pomodoro is traditionally 25 minutes of focus followed by a short break.', answer: true, why: 'Focus for 25, rest for 5, and take a longer break after four rounds. Simple, and it beats procrastination.' },
        { type: 'buzz', time: 20, q: 'Buzz in: name one of the four Eisenhower Matrix actions (e.g. Do...).', answer: 'Do, Schedule (Decide), Delegate, Delete' },
        { type: 'order', time: 30, q: 'Order a Pomodoro session.', items: ['Pick one task', 'Set a 25-minute timer', 'Work with no distractions', 'Take a 5-minute break'], why: 'One task, one timer, no phone. Then rest properly so your next round is just as sharp.' },
        { type: 'poll', time: 20, q: 'What distracts you most when you try to focus?', options: ['My phone', 'Noise or people', 'My own thoughts', 'Being tired or hungry'] },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'mc', time: 20, q: 'In the UK, what does an apprenticeship combine?', options: ['Paid work with training towards a qualification', 'Unpaid work experience only', 'Full-time university study', 'A gap year abroad'], answer: 0, why: 'Apprentices earn a wage, get real experience and study, often with a qualification at the end. No tuition fees.' },
        { type: 'tf', time: 15, q: 'Multitasking makes most people faster and more accurate.', answer: false, why: 'Switching between tasks costs time and focus. Doing one thing at a time is usually quicker overall.' },
        { type: 'cloud', time: 30, q: 'One word: a skill every employer wants.' },
        { type: 'mc', time: 20, q: 'What is the main purpose of a CV?', options: ['To show your skills and experience so you get an interview', 'To list every hobby you have ever had', 'To replace a job application', 'To show your exam timetable'], answer: 0, why: 'A CV is a short advert for you. Keep it clear, honest and matched to the job, usually one or two pages.' },
        { type: 'slider', time: 20, q: 'Out of 10, how focused has your week been?', min: 1, max: 10 }
      ]
    },

    /* 4 ---------------------------------------------------------------- */
    {
      id: 'six-pillars-physically',
      title: 'Six Pillars Challenge: Physically',
      blurb: 'Sleep, move, drink, eat: fuel the body that carries your goals.',
      topic: 'Health',
      audience: 'KS3, KS4, 16-19, staff',
      minutes: 12,
      calm: false,
      questions: [
        { type: 'slider', time: 20, q: 'Roughly how many hours of sleep do most teenagers need each night?', min: 5, max: 12, answer: 9, tolerance: 1, why: 'Teenagers generally need around 8 to 10 hours. Sleep is when your brain stores what you learned today.' },
        { type: 'mc', time: 20, q: 'The NHS Eatwell Guide suggests how many portions of fruit and veg a day, at least?', options: ['5', '2', '10', '1'], answer: 0, why: 'At least 5 a day. Fresh, frozen, tinned and dried all count, and a small glass of juice counts once.' },
        { type: 'tf', time: 15, q: 'Scrolling on a bright screen in bed can make it harder to fall asleep.', answer: true, why: 'Screens keep your brain alert. Try putting your phone away 30 to 60 minutes before sleep.' },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'mc', time: 20, q: 'UK guidance says children and young people should be active for an average of at least...', options: ['60 minutes a day', '10 minutes a week', '3 hours a day', '30 minutes a month'], answer: 0, why: 'About an hour a day across the week. Walking, dancing, sport and cycling all count.' },
        { type: 'tf', time: 15, q: 'Feeling thirsty can be an early sign you need to drink more water.', answer: true, why: 'Even mild dehydration can affect mood and concentration. Keep a water bottle handy through the day.' },
        { type: 'cloud', time: 30, q: 'One word: your favourite way to move your body.' },
        { type: 'mc', time: 20, q: 'Which breakfast is most likely to keep your energy steady all morning?', options: ['Porridge with fruit', 'A can of energy drink', 'Nothing at all', 'A chocolate bar'], answer: 0, why: 'Slow-release carbs plus fruit give steady energy. Sugary options spike then crash.' },
        { type: 'order', time: 30, q: 'Order a good wind-down routine, starting earliest.', items: ['Finish caffeine by the afternoon', 'Dim lights and put the phone away', 'Read or stretch quietly', 'Lights out at a regular time'], why: 'Consistency is the secret. A regular bedtime trains your body clock to feel sleepy at the right time.' },
        { type: 'buzz', time: 20, q: 'Buzz in: which non-emergency NHS number can you call for health advice?', answer: 'NHS 111' },
        { type: 'poll', time: 20, q: 'Which physical habit do you want to improve this week?', options: ['Sleep', 'Movement', 'Water', 'Food'] }
      ]
    },

    /* 5 ---------------------------------------------------------------- */
    {
      id: 'six-pillars-socially',
      title: 'Six Pillars Challenge: Socially',
      blurb: 'Kindness, connection and listening: the skills that make every room better.',
      topic: 'PSHE: relationships',
      audience: 'KS3, KS4, 16-19',
      minutes: 12,
      calm: false,
      questions: [
        { type: 'mc', time: 20, q: 'Which is a sign of really good listening?', options: ['Asking a follow-up question about what they said', 'Checking your phone while they talk', 'Planning your reply the whole time', 'Changing the subject to you'], answer: 0, why: 'A follow-up question proves you heard them. People remember how listened-to you made them feel.' },
        { type: 'cloud', time: 30, q: 'One word: what makes someone easy to talk to?' },
        { type: 'tf', time: 15, q: 'Small acts of kindness can boost the mood of the person who does them, too.', answer: true, why: 'Kindness works both ways. Helping others is one of the simplest ways to lift your own day.' },
        { type: 'poll', time: 20, q: 'Would you rather...', options: ['Have one very close friend', 'Have a big group of good friends'] },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'mc', time: 20, q: 'Someone new joins your class and sits alone. What could you do?', options: ['Say hi and invite them to join your group', 'Wait for the teacher to sort it', 'Stare until they notice', 'Nothing, it\u2019s not your problem'], answer: 0, why: 'One small "hi" can change someone\u2019s whole week. Remember how it felt to be new.' },
        { type: 'order', time: 30, q: 'Put these steps for sorting out a disagreement in order.', items: ['Calm down first', 'Listen to their side', 'Explain yours using "I feel..."', 'Agree a way forward'], why: 'Listening first lowers the temperature. "I feel" statements share your view without blaming.' },
        { type: 'poll', time: 20, q: 'In any healthy relationship (friends, family or partner), which matters most to you?', options: ['Respect', 'Trust', 'Honesty', 'Having fun together'] },
        { type: 'tf', time: 15, q: 'In a healthy relationship, it\u2019s OK for one person to check the other\u2019s phone without asking.', answer: false, why: 'Healthy relationships are built on trust and respect for privacy. Controlling behaviour is a red flag.' },
        { type: 'buzz', time: 20, q: 'Buzz in: name one thing you could say to thank a friend today.', answer: 'Any kind, specific thanks counts!' },
        { type: 'slider', time: 20, q: 'Out of 10, how connected do you feel to the people in this room?', min: 1, max: 10 }
      ]
    },

    /* 6 ---------------------------------------------------------------- */
    {
      id: 'icebreaker-party',
      title: 'Icebreaker Party',
      blurb: 'Would-you-rather, word clouds and fun trivia to get any room talking.',
      topic: 'Icebreakers',
      audience: 'Any group',
      minutes: 10,
      calm: false,
      questions: [
        { type: 'cloud', time: 30, q: 'Describe your weekend in one word.' },
        { type: 'poll', time: 20, q: 'Where would you rather live?', options: ['Big city', 'By the sea', 'In the countryside', 'Abroad somewhere hot'] },
        { type: 'poll', time: 20, q: 'Would you rather...', options: ['Be able to fly', 'Be invisible', 'Read minds', 'Time travel'] },
        { type: 'mc', time: 20, q: 'Which animal is the national animal of Scotland?', options: ['Unicorn', 'Red deer', 'Golden eagle', 'Highland cow'], answer: 0, why: 'Yes, really, the unicorn! It has appeared on Scottish royal coats of arms for centuries.' },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'poll', time: 20, q: 'Best crisp flavour?', options: ['Salt and vinegar', 'Cheese and onion', 'Ready salted', 'Prawn cocktail'] },
        { type: 'tf', time: 15, q: 'A group of flamingos is called a "flamboyance".', answer: true, why: 'Fitting, right? Collective nouns for animals are often wonderfully odd. A group of owls is a "parliament".' },
        { type: 'cloud', time: 30, q: 'One word: your dream job as a kid.' },
        { type: 'slider', time: 20, q: 'Guess: how many keys are on a standard piano?', min: 40, max: 120, answer: 88, tolerance: 6, why: 'A standard piano has 88 keys: 52 white and 36 black.' },
        { type: 'buzz', time: 20, q: 'Buzz in: name a UK football club with "United" in its name.', answer: 'e.g. Manchester, Leeds, Newcastle, Sheffield, Cambridge, Dundee United' },
        { type: 'poll', time: 20, q: 'What kind of leader are you?', options: ['The organiser', 'The hype person', 'The listener', 'The ideas person'] }
      ]
    },

    /* 7 ---------------------------------------------------------------- */
    {
      id: 'money-moves',
      title: 'Money Moves',
      blurb: 'Payslips, tax, budgets and scams: real money skills for life after school.',
      topic: 'Financial education',
      audience: '16-19',
      minutes: 14,
      calm: false,
      questions: [
        { type: 'mc', time: 20, q: 'On a UK payslip, what is "gross pay"?', options: ['Your pay before tax and deductions', 'Your pay after tax', 'Your bonus only', 'Your pension'], answer: 0, why: 'Gross is before deductions, net is what lands in your account. Always check both on your payslip.' },
        { type: 'mc', time: 20, q: 'What does PAYE stand for?', options: ['Pay As You Earn', 'Pay After Your Expenses', 'Personal Account Yearly Earnings', 'Pay And Yield Evenly'], answer: 0, why: 'Your employer takes Income Tax and National Insurance from your wages before you are paid, then sends it to HMRC.' },
        { type: 'slider', time: 20, q: 'Tax-free Personal Allowance in the UK in 2026/27 (in pounds)?', min: 5000, max: 20000, answer: 12570, tolerance: 1000, why: 'In 2026/27 most people can earn \u00a312,570 a year before paying Income Tax. It has been frozen at this level for years.' },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'tf', time: 15, q: 'The tax code on your payslip tells your employer how much tax-free pay you get.', answer: true, why: 'Check it! An emergency or wrong tax code can mean paying too much tax. HMRC can correct it.' },
        { type: 'order', time: 30, q: 'Order the steps to build a simple monthly budget.', items: ['Work out your income', 'List your fixed costs (rent, phone, travel)', 'Set amounts for flexible spending', 'Save or plan what\u2019s left'], why: 'Income first, needs next, wants after. Even saving a small amount each month builds a safety net.' },
        { type: 'mc', time: 20, q: 'For most UK undergraduate student loans, when do you start repaying?', options: ['Only once you earn over a set income threshold', 'The day you start university', 'Straight after your first term', 'Never, they are grants'], answer: 0, why: 'Repayments come from your salary only when you earn above a threshold, and pause if your income drops below it.' },
        { type: 'buzz', time: 20, q: 'Buzz in: name the UK\u2019s tax authority (the organisation that collects tax).', answer: 'HMRC (HM Revenue and Customs)' },
        { type: 'mc', time: 20, q: 'Someone online offers \u00a3500 to "just let money pass through" your bank account. This is...', options: ['Money muling, which is a crime', 'An easy side hustle', 'A normal bank transfer', 'A government scheme'], answer: 0, why: 'Money mules help criminals launder money and can face prosecution and a blocked bank account. Say no and tell someone.' },
        { type: 'tf', time: 15, q: 'Buy Now Pay Later is free money with no downsides.', answer: false, why: 'It\u2019s borrowing. Missed payments can bring fees and may affect your credit record. Only use it if you can pay in full.' },
        { type: 'cloud', time: 30, q: 'One word: what would you save up for first?' },
        { type: 'poll', time: 20, q: 'How confident do you feel about managing your own money?', options: ['Very confident', 'Fairly confident', 'A bit unsure', 'Not yet, but learning'] }
      ]
    },

    /* 8 ---------------------------------------------------------------- */
    {
      id: 'online-life-safe-or-scam',
      title: 'Online Life: Safe or Scam?',
      blurb: 'Spot the scam, protect your privacy and own your digital footprint.',
      topic: 'Online safety',
      audience: 'KS4, 16-19',
      minutes: 12,
      calm: true,
      questions: [
        { type: 'tf', time: 15, q: 'A text says your parcel is held and asks you to pay \u00a31.45 via a link. It is probably safe.', answer: false, why: 'Classic "smishing". Don\u2019t tap the link. You can forward scam texts for free to 7726 in the UK.' },
        { type: 'mc', time: 20, q: 'Which is the strongest password approach?', options: ['Three random words joined together, unique to each account', 'Your pet\u2019s name and birthday', 'The same password everywhere', 'password123'], answer: 0, why: 'The UK\u2019s National Cyber Security Centre recommends three random words. Add two-step verification for extra protection.' },
        { type: 'poll', time: 20, q: 'How often do you check your privacy settings?', options: ['Regularly', 'Sometimes', 'Once, ages ago', 'Never thought about it'] },
        { type: 'mc', time: 20, q: 'What is two-step verification (2SV)?', options: ['A second check, like a code sent to your phone', 'Typing your password twice', 'Having two accounts', 'Logging in on two devices'], answer: 0, why: 'Even if someone gets your password, they still need the second step. Turn it on for email first.' },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'tf', time: 15, q: 'Deleting a post means nobody can ever see it again.', answer: false, why: 'Screenshots and shares can outlive a post. Pause before posting: would you be happy for a future employer to see it?' },
        { type: 'order', time: 30, q: 'You get a suspicious message from a "friend" asking for money. Order what to do.', items: ['Don\u2019t reply or pay', 'Contact your friend another way to check', 'Report and block the account', 'Tell a trusted adult'], why: 'Accounts get hacked. Checking through another channel stops most scams in their tracks.' },
        { type: 'cloud', time: 30, q: 'One word: a red flag that a message might be a scam.' },
        { type: 'mc', time: 20, q: 'A "friend" you only know online asks for private photos. What is the best response?', options: ['Say no, stop chatting, and tell a trusted adult or report it', 'Send one to keep them happy', 'Keep it secret', 'Ask them to send theirs first'], answer: 0, why: 'You have done nothing wrong by being asked. Report it to CEOP or talk to Childline (0800 1111) for support.' },
        { type: 'buzz', time: 20, q: 'Buzz in: what is your "digital footprint"?', answer: 'The trail of data you leave online' },
        { type: 'poll', time: 20, q: 'What is one thing you will change after today?', options: ['Update a password', 'Turn on 2SV', 'Check my privacy settings', 'Think before I post'] }
      ]
    },

    /* 9 ---------------------------------------------------------------- */
    {
      id: 'step-into-your-greatness',
      title: 'Step into Your Greatness',
      blurb: 'Know what you value, simplify the board, embolden your self-concept.',
      topic: 'Leadership and student voice',
      audience: 'KS4, 16-19, student leaders',
      minutes: 14,
      calm: false,
      questions: [
        { type: 'poll', time: 20, q: 'What kind of leader are you?', options: ['The visionary', 'The supporter', 'The organiser', 'The energiser'] },
        { type: 'cloud', time: 30, q: 'Know what you value: one word for something you value most.' },
        { type: 'mc', time: 20, q: 'Which is the best sign of a strong leader?', options: ['They listen and make others feel heard', 'They always talk the loudest', 'They never admit mistakes', 'They do everything alone'], answer: 0, why: 'Great leaders make others feel valued. Listening builds trust, and trust gets things done.' },
        { type: 'tf', time: 15, q: 'Leadership is only for people with a title like "Head Student".', answer: false, why: 'Leadership is a choice, not a badge. Helping someone, speaking up or setting an example is leading.' },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'mc', time: 20, q: '"Simplify the board" means...', options: ['Focus on the few things that matter most right now', 'Say yes to every opportunity', 'Quit anything hard', 'Do everything at once'], answer: 0, why: 'A cluttered board hides your best move. Fewer priorities means more energy for each one.' },
        { type: 'mc', time: 20, q: 'In squash, why do players return to the "T" after each shot?', options: ['It\u2019s the best central position to reach the next ball', 'It\u2019s where you rest', 'It\u2019s a rule of the game', 'To talk to the referee'], answer: 0, why: 'The T is home base. In life too, resetting to your centre after every hit keeps you ready for the next one.' },
        { type: 'order', time: 30, q: 'Put the Step into Your Greatness steps in order.', items: ['Know what you value', 'Simplify the board', 'Embolden your self-concept'], why: 'Values guide your choices, simplifying frees your focus, and a bolder self-belief lets you act on both.' },
        { type: 'buzz', time: 20, q: 'Buzz in: finish the phrase "Embolden your..."', answer: 'Self-concept' },
        { type: 'poll', time: 20, q: 'Which student voice role would you most like to try?', options: ['Student council', 'Peer mentor', 'Event organiser', 'Sports or club captain'] },
        { type: 'cloud', time: 30, q: 'Finish this: "I am someone who..." (one word)' },
        { type: 'slider', time: 20, q: 'Out of 10, how ready do you feel to step up this term?', min: 1, max: 10 }
      ]
    },

    /* 10 --------------------------------------------------------------- */
    {
      id: 'streak-sprint',
      title: 'Streak Sprint',
      blurb: 'Fast-fire general knowledge. Ten seconds a question. Keep the streak alive!',
      topic: 'General knowledge',
      audience: 'Any group',
      minutes: 8,
      calm: false,
      questions: [
        { type: 'mc', time: 10, q: 'What is the capital of Wales?', options: ['Cardiff', 'Swansea', 'Newport', 'Bangor'], answer: 0, why: 'Cardiff became the capital of Wales in 1955.' },
        { type: 'tf', time: 10, q: 'The River Thames flows through London.', answer: true, why: 'The Thames runs around 215 miles, from the Cotswolds out to the North Sea.' },
        { type: 'mc', time: 10, q: 'How many sides does a hexagon have?', options: ['6', '5', '8', '7'], answer: 0, why: 'Hex means six. Honeycomb cells are hexagons.' },
        { type: 'tug', time: 10, q: TUG, seconds: 10 },
        { type: 'mc', time: 10, q: 'Which planet is known as the Red Planet?', options: ['Mars', 'Venus', 'Jupiter', 'Mercury'], answer: 0, why: 'Iron oxide (rust) in its soil gives Mars its red colour.' },
        { type: 'tf', time: 10, q: 'Ben Nevis is the highest mountain in the UK.', answer: true, why: 'Ben Nevis in Scotland stands at about 1,345 metres.' },
        { type: 'buzz', time: 10, q: 'Buzz in: what is 12 x 12?', answer: '144' },
        { type: 'mc', time: 10, q: 'Who wrote "Romeo and Juliet"?', options: ['William Shakespeare', 'Charles Dickens', 'Jane Austen', 'Roald Dahl'], answer: 0, why: 'Shakespeare wrote it in the 1590s. It is still one of the most performed plays in the world.' },
        { type: 'order', time: 15, q: 'Smallest to biggest!', items: ['Atom', 'Ant', 'Elephant', 'Earth'], why: 'From the tiny building blocks of matter up to our whole planet.' },
        { type: 'mc', time: 10, q: 'What is the chemical formula for water?', options: ['H2O', 'CO2', 'O2', 'NaCl'], answer: 0, why: 'Two hydrogen atoms and one oxygen atom.' },
        { type: 'tf', time: 10, q: 'A spider is an insect.', answer: false, why: 'Spiders are arachnids: eight legs and two body parts. Insects have six legs and three parts.' },
        { type: 'slider', time: 10, q: 'Quick! How many days are in a leap year?', min: 360, max: 370, answer: 366, tolerance: 0, why: 'A leap year has 366 days, with 29 February added roughly every four years.' }
      ]
    },

    /* Starter Mix (keep last: tests look for it) */
    {
      id: 'starter-mix', title: 'Starter Mix', blurb: 'One of every round type, to try the whole show.',
      topic: 'Icebreaker', audience: 'Ages 11+', minutes: 10, calm: false,
      questions: [
        { type: 'mc', time: 20, q: 'Which of these helps a new classmate feel welcome?', options: ['Ignoring them until they speak', 'Learning their name and saying hello', 'Only talking about yourself', 'Sitting far away'], answer: 1, why: 'Using someone\'s name shows you noticed them.' },
        { type: 'tf', time: 15, q: 'Sleep helps your brain store what you learned today.', answer: true, why: 'Memories are consolidated while you sleep.' },
        { type: 'poll', time: 15, q: 'How do you recharge after a busy day?', options: ['Music', 'Being outside', 'Time with friends', 'Quiet time alone'] },
        { type: 'slider', time: 20, q: 'How many minutes of activity a day are recommended for young people?', min: 0, max: 120, answer: 60, tolerance: 10, why: 'The UK guideline is an average of 60 minutes a day.' },
        { type: 'cloud', time: 25, q: 'One word: what makes a good friend?' },
        { type: 'order', time: 30, q: 'Put these steps for calming down in a helpful order.', items: ['Notice the feeling', 'Take three slow breaths', 'Name what you need', 'Ask for help if needed'], why: 'Noticing comes first; then breath gives you space to choose.' },
        { type: 'tug', time: 10, seconds: 10, q: 'Team tug of war: tap as fast as you can!' },
        { type: 'buzz', time: 30, q: 'Name one trusted adult a young person could talk to at school.', answer: 'A teacher, tutor, pastoral lead or school nurse' }
      ]
    }
  ];
})();
