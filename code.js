(function () {
  'use strict';

  const PHASES = [
    {
      id: 1,
      month: 'Month 1',
      weeks: [1, 4],
      title: 'Learn exercise technique',
      short: 'Technique',
      tagline: 'Move well first. Strength follows.',
      description: 'Learn the shape of every movement, set your pace, and build the habit of showing up four times a week.',
      pillars: [
        'Move slowly enough to stay in control',
        'Use a comfortable, pain-free range',
        'Breathe out as you work',
        'Finish each set feeling steady'
      ],
      progressionNote: 'Base targets only. Clean repetitions are the win this month.',
      allowsDifficulty: false
    },
    {
      id: 2,
      month: 'Month 2',
      weeks: [5, 8],
      title: 'Improve movement control',
      short: 'Control',
      tagline: 'Own every inch of every rep.',
      description: 'The exercises stay the same. Your attention shifts to balance, steady tempo and full control from the first rep to the last.',
      pillars: [
        'Pause briefly without losing position',
        'Keep knees tracking smoothly over toes',
        'Stay balanced on split stances',
        'Keep your core gently braced'
      ],
      progressionNote: 'Base targets only. Control matters more than speed.',
      allowsDifficulty: false
    },
    {
      id: 3,
      month: 'Month 3',
      weeks: [9, 12],
      title: 'Develop strength',
      short: 'Strength',
      tagline: 'Repeat quality work, week after week.',
      description: 'Build work capacity with the same reliable movements. Focus on completing every prescribed set with the same clean form.',
      pillars: [
        'Complete every prescribed set',
        'Keep rest periods consistent',
        'Stay hydrated through the session',
        'Prioritise sleep on training nights'
      ],
      progressionNote: 'Base targets only. No automatic increases — technique decides when you progress.',
      allowsDifficulty: false
    },
    {
      id: 4,
      month: 'Month 4',
      weeks: [13, 16],
      title: 'Gradually increase difficulty',
      short: 'Difficulty',
      tagline: 'Progress only when you approve it.',
      description: 'You may now choose optional difficulty layers after reviewing your readiness. The prescribed sets and repetitions never change on their own.',
      pillars: [
        'Choose difficulty only if technique stays clean',
        'Never trade form for extra reps',
        'Keep one or two easy recovery days',
        'Stop if pain increases'
      ],
      progressionNote: 'Review below and confirm before any optional difficulty layer is applied. Nothing changes automatically.',
      allowsDifficulty: true
    },
    {
      id: 5,
      month: 'Month 5',
      weeks: [17, 20],
      title: 'Improve consistency & performance',
      short: 'Consistency',
      tagline: 'Finish what you started.',
      description: 'Bring everything together: four sessions a week, balanced meals, good sleep and recovery you actually take. Review your progress and confirm your plan.',
      pillars: [
        'Protect your four weekly sessions',
        'Keep the weekly habits ticking',
        'Use your check-ins to spot patterns',
        'Finish the 20 weeks with no pain setbacks'
      ],
      progressionNote: 'Your final review is yours to confirm. Optional difficulty layers stay off unless you choose them.',
      allowsDifficulty: true
    }
  ];

  const DIFFICULTY_LAYERS = [
    {
      id: 'tempo',
      label: 'Slow 3-second lowering',
      description: 'Lower for a controlled three-count on squats, lunges, split squats, glute bridges and calf raises.'
    },
    {
      id: 'pause',
      label: '2-second pause at the hardest point',
      description: 'Pause for two seconds at the bottom of squats, split squats and reverse lunges, or the top of glute bridges.'
    },
    {
      id: 'walk',
      label: 'Add 5 minutes to Saturday’s brisk walk',
      description: 'Extend the Saturday walk timer by five minutes (15 → 20 minutes) when you confirm this layer.'
    }
  ];

  const EXERCISES = {
    squats: {
      name: 'Squats',
      category: 'Legs',
      focus: 'Lower body',
      muscles: ['Quads', 'Glutes', 'Core'],
      summary: 'A bodyweight squat builds strong legs and hips while teaching you to control your own bodyweight.',
      cues: ['Feet about hip-width apart, toes slightly out', 'Sit your hips back and down', 'Keep knees tracking over toes', 'Push through the whole foot to stand tall'],
      safety: 'Use a chair behind you as a depth guide if you feel unsteady.',
      rest: 60,
      isLowerBody: true
    },
    'reverse-lunges': {
      name: 'Reverse Lunges',
      category: 'Legs',
      focus: 'Single-leg strength',
      muscles: ['Quads', 'Glutes', 'Balance'],
      summary: 'Step back under control, lower both knees with balance, and drive through the front foot to return.',
      cues: ['Start tall with feet hip-width apart', 'Step one foot back and lower softly', 'Keep front knee over the middle of the foot', 'Push through the front foot to stand'],
      safety: 'Hold a wall lightly for balance if needed. Use a shorter range if knees complain.',
      rest: 60,
      isLowerBody: true
    },
    'glute-bridges': {
      name: 'Glute Bridges',
      category: 'Legs',
      focus: 'Hip strength',
      muscles: ['Glutes', 'Hamstrings', 'Core'],
      summary: 'Lying on your back, press through your feet and lift your hips until shoulders, hips and knees form a line.',
      cues: ['Feet flat, heels close to hips', 'Squeeze glutes before lifting', 'Lift hips without arching your lower back', 'Lower slowly to the floor'],
      safety: 'Keep the movement smooth and stop short of any pinch in the lower back.',
      rest: 45,
      isLowerBody: true
    },
    'calf-raises': {
      name: 'Calf Raises',
      category: 'Legs',
      focus: 'Lower-leg strength',
      muscles: ['Calves', 'Ankles'],
      summary: 'Rise onto the balls of your feet, pause briefly at the top, and lower your heels under control.',
      cues: ['Stand tall near a wall for light balance', 'Rise onto the balls of your feet', 'Pause at the top without rolling ankles out', 'Lower heels slowly'],
      safety: 'Keep full control — no bouncing at the bottom.',
      rest: 45,
      isLowerBody: true
    },
    'dead-bug': {
      name: 'Dead Bug',
      category: 'Core',
      focus: 'Core stability',
      muscles: ['Deep core', 'Hip flexors', 'Coordination'],
      summary: 'Lying on your back, alternate extending opposite arm and leg while keeping your lower back gently connected to the floor.',
      cues: ['Start with knees above hips and arms up', 'Gently brace your midsection', 'Extend opposite arm and leg slowly', 'Return with control and switch sides'],
      safety: 'Reduce the leg reach if your lower back lifts from the floor.',
      rest: 45,
      isLowerBody: false
    },
    'wall-push-ups': {
      name: 'Wall Push-ups',
      category: 'Upper body',
      focus: 'Shoulder-safe push',
      muscles: ['Chest', 'Shoulders', 'Triceps'],
      summary: 'A gentle standing push against a wall. Available only after shoulder clearance and only on pain-free days.',
      cues: ['Hands on the wall at chest height', 'Body in one straight line from head to heels', 'Lower chest toward the wall slowly', 'Push away gently; stop if pain increases'],
      safety: 'Gated exercise: requires shoulder clearance in Settings and a pain-free confirmation on the day. Skip without guilt if either is missing.',
      rest: 45,
      isLowerBody: false,
      gated: true
    },
    'bird-dog': {
      name: 'Bird Dog',
      category: 'Core',
      focus: 'Back & core control',
      muscles: ['Core', 'Lower back', 'Glutes'],
      summary: 'From hands and knees, reach one arm forward and the opposite leg back while keeping your trunk completely still.',
      cues: ['Hands under shoulders, knees under hips', 'Brace gently before reaching', 'Extend opposite arm and leg to shoulder height', 'Keep hips level — no twisting'],
      safety: 'Small, controlled reaches are better than high, wobbly ones.',
      rest: 45,
      isLowerBody: false
    },
    'scapular-mobility': {
      name: 'Gentle Scapular Mobility',
      category: 'Mobility',
      focus: 'Shoulder-friendly mobility',
      muscles: ['Shoulder blades', 'Upper back'],
      summary: 'Slow, small shoulder circles and shoulder-blade glides to keep the upper back moving comfortably without loading the shoulder.',
      cues: ['Stand tall with shoulders relaxed', 'Make slow, small circles with the elbows', 'Move only within a comfortable range', 'Stop immediately if you feel pain'],
      safety: 'Mobility only — no forceful stretching and no weights.',
      rest: 0,
      isLowerBody: false
    },
    walking: {
      name: 'Walking',
      category: 'Cardio',
      focus: 'Easy aerobic base',
      muscles: ['Heart & lungs', 'Legs'],
      summary: 'A relaxed fifteen-minute walk to build aerobic base and support recovery.',
      cues: ['Walk at a conversational pace', 'Stand tall and let arms swing naturally', 'Choose flat, comfortable shoes', 'Finish feeling refreshed, not drained'],
      safety: 'Choose a safe route and keep water with you in hot weather.',
      rest: 0,
      isLowerBody: false
    },
    'split-squats': {
      name: 'Split Squats',
      category: 'Legs',
      focus: 'Single-leg strength',
      muscles: ['Quads', 'Glutes', 'Balance'],
      summary: 'From a staggered stance, lower straight down under control and press back up without moving your feet.',
      cues: ['Take a comfortable split stance', 'Lower the back knee toward the floor', 'Keep most of the pressure through the front foot', 'Press through the front foot to stand'],
      safety: 'Use a wall for balance and shorten the range if needed.',
      rest: 60,
      isLowerBody: true
    },
    'wall-sit': {
      name: 'Wall Sit',
      category: 'Legs',
      focus: 'Leg endurance',
      muscles: ['Quads', 'Glutes', 'Core'],
      summary: 'Hold a seated position against a wall with thighs working hard and steady breathing.',
      cues: ['Back flat against a wall', 'Walk feet forward until knees are near a right angle', 'Keep knees over ankles', 'Breathe steadily for the full hold'],
      safety: 'Come up earlier if knees hurt or you cannot keep good position.',
      rest: 60,
      isLowerBody: true
    },
    'brisk-walking': {
      name: 'Brisk Walking',
      category: 'Cardio',
      focus: 'Aerobic conditioning',
      muscles: ['Heart & lungs', 'Legs', 'Glutes'],
      summary: 'A purposeful fifteen-to-twenty-minute walk at a faster, still manageable pace.',
      cues: ['Walk faster than a stroll but stay able to talk', 'Stand tall with quick, natural steps', 'Swing arms comfortably', 'Cool down with an easy pace for the last minute'],
      safety: 'Build intensity gradually and choose a safe route.',
      rest: 0,
      isLowerBody: false
    }
  };

  const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

  const DAYS = {
    mon: { id: 'mon', index: 0, name: 'Monday', short: 'Mon', type: 'training', title: 'Legs + Core', tagline: 'Build the foundation', accent: 'legs', duration: '35–40 min' },
    tue: { id: 'tue', index: 1, name: 'Tuesday', short: 'Tue', type: 'training', title: 'Upper Body', subtitle: 'Shoulder-safe', tagline: 'Move gently, load nothing painful', accent: 'upper', duration: '30–35 min', safety: true },
    wed: { id: 'wed', index: 2, name: 'Wednesday', short: 'Wed', type: 'recovery', title: 'Recovery Day', tagline: 'Let your body absorb the work', accent: 'recovery' },
    thu: { id: 'thu', index: 3, name: 'Thursday', short: 'Thu', type: 'training', title: 'Legs', tagline: 'Strength, balance and control', accent: 'legs', duration: '35–40 min' },
    fri: { id: 'fri', index: 4, name: 'Friday', short: 'Fri', type: 'recovery', title: 'Recovery Day', tagline: 'Easy movement only — no hard session', accent: 'recovery' },
    sat: { id: 'sat', index: 5, name: 'Saturday', short: 'Sat', type: 'training', title: 'Full Body', tagline: 'Put it all together', accent: 'full', duration: '40–45 min' },
    sun: { id: 'sun', index: 6, name: 'Sunday', short: 'Sun', type: 'recovery', title: 'Recovery Day', tagline: 'Rest, refuel and reset for the week', accent: 'recovery' }
  };

  const SCHEDULE = {
    mon: [
      { id: 'squats', sets: 3, reps: 12, kind: 'reps' },
      { id: 'reverse-lunges', sets: 3, reps: 10, kind: 'reps' },
      { id: 'glute-bridges', sets: 3, reps: 15, kind: 'reps' },
      { id: 'calf-raises', sets: 3, reps: 20, kind: 'reps' },
      { id: 'dead-bug', sets: 3, reps: 10, kind: 'reps' }
    ],
    tue: [
      { id: 'wall-push-ups', sets: 2, reps: 10, kind: 'reps', gated: true },
      { id: 'bird-dog', sets: 3, reps: 10, kind: 'reps' },
      { id: 'scapular-mobility', sets: 1, seconds: 300, kind: 'duration', targetDisplay: '5 minutes' },
      { id: 'walking', sets: 1, seconds: 900, kind: 'duration', targetDisplay: '15 minutes' }
    ],
    thu: [
      { id: 'squats', sets: 3, reps: 12, kind: 'reps' },
      { id: 'split-squats', sets: 2, reps: 8, kind: 'reps' },
      { id: 'glute-bridges', sets: 3, reps: 15, kind: 'reps' },
      { id: 'calf-raises', sets: 3, reps: 20, kind: 'reps' },
      { id: 'wall-sit', sets: 2, seconds: 30, kind: 'duration' }
    ],
    sat: [
      { id: 'squats', sets: 3, reps: 12, kind: 'reps' },
      { id: 'reverse-lunges', sets: 2, reps: 10, kind: 'reps' },
      { id: 'glute-bridges', sets: 3, reps: 15, kind: 'reps' },
      { id: 'dead-bug', sets: 3, reps: 10, kind: 'reps' },
      { id: 'brisk-walking', sets: 1, seconds: 900, maxSeconds: 1200, kind: 'duration', targetDisplay: '15–20 minutes' }
    ]
  };

  const TRAINING_DAYS = ['mon', 'tue', 'thu', 'sat'];

  const HABITS = [
    { id: 'sessions', label: 'Complete 4 scheduled training sessions', description: 'Updates from your real workout log.', icon: 'dumbbell', auto: true },
    { id: 'balancedMeals', label: 'Eat balanced meals', description: 'Regular meals with eggs, legumes, vegetables and fruit.', icon: 'apple' },
    { id: 'water', label: 'Drink water regularly', description: 'Keep water close and sip through the day.', icon: 'drop' },
    { id: 'sleep', label: 'Sleep sufficiently', description: 'Aim for consistent, restful nights.', icon: 'moon' },
    { id: 'recovery', label: 'Take recovery days', description: 'Keep Wednesday, Friday and Sunday easy.', icon: 'heart' },
    { id: 'painFree', label: 'Avoid training through pain', description: 'Stop and reassess if pain increases.', icon: 'shield' }
  ];

  const MEALS = [
    { id: 'breakfast', name: 'Breakfast', time: '08:00', icon: 'sunrise', note: 'A steady start with protein and fruit.' },
    { id: 'lunch', name: 'Lunch', time: '13:00', icon: 'sun', note: 'Legumes, a starch, salad and olive oil.' },
    { id: 'snack', name: 'Snack', time: '16:30', icon: 'coffee', note: 'Simple fuel between lunch and dinner.' },
    { id: 'dinner', name: 'Dinner', time: '20:00', icon: 'moon', note: 'Warm, familiar and filling.' }
  ];

  const PRICE_BOOK = [
    { id: 'eggs', name: 'Eggs', unit: 'per egg', price: 0.65, group: 'Protein & dairy' },
    { id: 'milk', name: 'Milk', unit: 'per glass (≈250 ml)', price: 0.60, group: 'Protein & dairy' },
    { id: 'yogurt', name: 'Yogurt', unit: 'per pot (≈125 g)', price: 0.80, group: 'Protein & dairy' },
    { id: 'chicken', name: 'Chicken', unit: 'per portion (≈120 g)', price: 2.20, group: 'Protein & dairy' },
    { id: 'sardines', name: 'Sardines', unit: 'per portion (≈100 g)', price: 1.80, group: 'Protein & dairy' },
    { id: 'ojja', name: 'Ojja base with eggs', unit: 'per serving (2 eggs)', price: 1.80, group: 'Prepared bases' },
    { id: 'tomatoPepper', name: 'Tomato & pepper base', unit: 'per serving', price: 0.60, group: 'Prepared bases' },
    { id: 'lentils', name: 'Lentils', unit: 'per bowl (≈200 g cooked)', price: 0.85, group: 'Legumes & grains' },
    { id: 'lentilsBeans', name: 'Lentils or beans', unit: 'per bowl (≈200 g cooked)', price: 0.90, group: 'Legumes & grains' },
    { id: 'chickpeas', name: 'Chickpeas', unit: 'per bowl (≈200 g cooked)', price: 0.85, group: 'Legumes & grains' },
    { id: 'beans', name: 'Beans', unit: 'per bowl (≈200 g cooked)', price: 0.90, group: 'Legumes & grains' },
    { id: 'couscous', name: 'Couscous', unit: 'per portion (≈100 g dry)', price: 0.60, group: 'Legumes & grains' },
    { id: 'breadCouscous', name: 'Bread or couscous', unit: 'per portion', price: 0.55, group: 'Legumes & grains' },
    { id: 'bread', name: 'Bread', unit: 'per portion (≈80 g)', price: 0.40, group: 'Bakery' },
    { id: 'smallBread', name: 'Bread (snack slice)', unit: 'per slice (≈40 g)', price: 0.20, group: 'Bakery' },
    { id: 'potatoes', name: 'Potatoes', unit: 'per portion (≈250 g)', price: 0.70, group: 'Vegetables' },
    { id: 'onion', name: 'Onion', unit: 'per onion', price: 0.25, group: 'Vegetables' },
    { id: 'salad', name: 'Salad', unit: 'per bowl', price: 0.80, group: 'Vegetables' },
    { id: 'vegetables', name: 'Seasonal vegetables', unit: 'per bowl', price: 0.90, group: 'Vegetables' },
    { id: 'fruit', name: 'Seasonal fruit', unit: 'per piece', price: 0.90, group: 'Fruit' },
    { id: 'banana', name: 'Banana', unit: 'per banana', price: 0.50, group: 'Fruit' },
    { id: 'oliveOil', name: 'Olive oil', unit: 'per tablespoon', price: 0.30, group: 'Pantry' },
    { id: 'harissa', name: 'Harissa', unit: 'per teaspoon', price: 0.10, group: 'Pantry' }
  ];

  const DEFAULT_PLAN = {
    breakfast: [
      { id: 'eggs', qty: 2, unit: 'eggs' },
      { id: 'bread', qty: 1, unit: 'portion (≈80 g)' },
      { id: 'milk', qty: 1, unit: 'glass (≈250 ml)' },
      { id: 'fruit', qty: 1, unit: 'piece' }
    ],
    lunch: [
      { id: 'lentilsBeans', qty: 1, unit: 'bowl (≈200 g cooked)' },
      { id: 'breadCouscous', qty: 1, unit: 'portion' },
      { id: 'salad', qty: 1, unit: 'bowl' },
      { id: 'oliveOil', qty: 1, unit: 'tablespoon' }
    ],
    snack: [
      { id: 'yogurt', qty: 1, unit: 'pot (≈125 g)' },
      { id: 'banana', qty: 1, unit: 'banana' },
      { id: 'smallBread', qty: 1, unit: 'slice (≈40 g)' }
    ],
    dinner: [
      { id: 'ojja', qty: 1, unit: 'serving (2 eggs)' },
      { id: 'bread', qty: 1, unit: 'portion (≈80 g)' },
      { id: 'vegetables', qty: 1, unit: 'bowl' }
    ]
  };

  const ALTERNATIVES = [
    {
      id: 'chickpea-couscous',
      name: 'Chickpea Couscous',
      slot: 'lunch',
      region: 'Tunisian',
      description: 'Fluffy couscous with chickpeas, seasonal vegetables and a thread of olive oil.',
      tags: ['Fibre-rich', 'Warm bowl'],
      items: [
        { id: 'chickpeas', qty: 1, unit: 'bowl (≈200 g cooked)' },
        { id: 'couscous', qty: 1, unit: 'portion (≈100 g dry)' },
        { id: 'vegetables', qty: 1, unit: 'bowl' },
        { id: 'oliveOil', qty: 1, unit: 'tablespoon' }
      ]
    },
    {
      id: 'sardine-ojja',
      name: 'Sardine Ojja',
      slot: 'dinner',
      region: 'Tunisian',
      description: 'Sardines simmered in a light tomato-pepper sauce with bread and a fresh side salad.',
      tags: ['Omega-3', 'One pan'],
      items: [
        { id: 'sardines', qty: 1, unit: 'portion (≈100 g)' },
        { id: 'tomatoPepper', qty: 1, unit: 'serving' },
        { id: 'onion', qty: 0.5, unit: 'onion' },
        { id: 'bread', qty: 1, unit: 'portion (≈80 g)' },
        { id: 'salad', qty: 1, unit: 'bowl' }
      ]
    },
    {
      id: 'lentil-soup',
      name: 'Lentil Soup with Bread',
      slot: 'lunch',
      region: 'Tunisian',
      description: 'A simple, comforting lentil soup with cumin, bread and a crisp salad on the side.',
      tags: ['Budget-friendly', 'Comfort'],
      items: [
        { id: 'lentils', qty: 1, unit: 'bowl (≈200 g cooked)' },
        { id: 'bread', qty: 1, unit: 'portion (≈80 g)' },
        { id: 'salad', qty: 1, unit: 'bowl' },
        { id: 'oliveOil', qty: 1, unit: 'tablespoon' }
      ]
    },
    {
      id: 'white-bean-stew',
      name: 'White Bean Stew',
      slot: 'lunch',
      region: 'Tunisian',
      description: 'Soft white beans in a tomato and pepper sauce with bread, salad and olive oil.',
      tags: ['Plant protein', 'Fibre-rich'],
      items: [
        { id: 'beans', qty: 1, unit: 'bowl (≈200 g cooked)' },
        { id: 'tomatoPepper', qty: 1, unit: 'serving' },
        { id: 'bread', qty: 1, unit: 'portion (≈80 g)' },
        { id: 'salad', qty: 1, unit: 'bowl' },
        { id: 'oliveOil', qty: 1, unit: 'tablespoon' }
      ]
    },
    {
      id: 'chicken-couscous',
      name: 'Chicken Couscous',
      slot: 'lunch',
      region: 'Tunisian',
      description: 'Couscous with a modest portion of chicken and plenty of seasonal vegetables.',
      tags: ['Higher protein', 'Sunday-style'],
      items: [
        { id: 'chicken', qty: 1, unit: 'portion (≈120 g)' },
        { id: 'couscous', qty: 1, unit: 'portion (≈100 g dry)' },
        { id: 'vegetables', qty: 1, unit: 'bowl' },
        { id: 'oliveOil', qty: 1, unit: 'tablespoon' }
      ]
    },
    {
      id: 'potato-egg-plate',
      name: 'Baked Potato & Egg Plate',
      slot: 'dinner',
      region: 'Tunisian',
      description: 'Potatoes with two eggs, a fresh salad and olive oil — easy, filling and inexpensive.',
      tags: ['Simple', 'Filling'],
      items: [
        { id: 'potatoes', qty: 1, unit: 'portion (≈250 g)' },
        { id: 'eggs', qty: 2, unit: 'eggs' },
        { id: 'salad', qty: 1, unit: 'bowl' },
        { id: 'oliveOil', qty: 1, unit: 'tablespoon' }
      ]
    },
    {
      id: 'chickpea-skillet',
      name: 'Spiced Chickpea & Egg Skillet',
      slot: 'dinner',
      region: 'Tunisian',
      description: 'Chickpeas and seasonal vegetables with an egg on top, served with bread.',
      tags: ['One pan', 'Plant protein'],
      items: [
        { id: 'chickpeas', qty: 1, unit: 'bowl (≈200 g cooked)' },
        { id: 'vegetables', qty: 1, unit: 'bowl' },
        { id: 'eggs', qty: 1, unit: 'egg' },
        { id: 'bread', qty: 1, unit: 'portion (≈80 g)' },
        { id: 'oliveOil', qty: 1, unit: 'tablespoon' }
      ]
    },
    {
      id: 'sardine-sandwich',
      name: 'Sardine & Salad Sandwich',
      slot: 'lunch',
      region: 'Tunisian',
      description: 'Sardines mashed with olive oil and served with salad inside fresh bread.',
      tags: ['Quick', 'Omega-3'],
      items: [
        { id: 'sardines', qty: 1, unit: 'portion (≈100 g)' },
        { id: 'bread', qty: 1, unit: 'portion (≈80 g)' },
        { id: 'salad', qty: 1, unit: 'bowl' },
        { id: 'oliveOil', qty: 1, unit: 'tablespoon' }
      ]
    },
    {
      id: 'milk-fruit-breakfast',
      name: 'Milk, Banana & Egg Toast',
      slot: 'breakfast',
      region: 'Tunisian',
      description: 'A quick breakfast with milk, banana, an egg and a slice of bread.',
      tags: ['Quick start', 'Budget-friendly'],
      items: [
        { id: 'milk', qty: 1, unit: 'glass (≈250 ml)' },
        { id: 'banana', qty: 1, unit: 'banana' },
        { id: 'eggs', qty: 1, unit: 'egg' },
        { id: 'bread', qty: 1, unit: 'portion (≈80 g)' }
      ]
    },
    {
      id: 'yogurt-fruit-bowl',
      name: 'Yogurt & Seasonal Fruit Bowl',
      slot: 'snack',
      region: 'Tunisian',
      description: 'Yogurt with banana and seasonal fruit — no cooking needed.',
      tags: ['No cooking', 'Fresh'],
      items: [
        { id: 'yogurt', qty: 1, unit: 'pot (≈125 g)' },
        { id: 'banana', qty: 1, unit: 'banana' },
        { id: 'fruit', qty: 1, unit: 'piece' }
      ]
    },
    {
      id: 'lentil-couscous',
      name: 'Lentils & Couscous Bowl',
      slot: 'dinner',
      region: 'Tunisian',
      description: 'Lentils and couscous topped with seasonal vegetables and olive oil.',
      tags: ['Plant protein', 'Filling'],
      items: [
        { id: 'lentils', qty: 1, unit: 'bowl (≈200 g cooked)' },
        { id: 'couscous', qty: 1, unit: 'portion (≈100 g dry)' },
        { id: 'vegetables', qty: 1, unit: 'bowl' },
        { id: 'oliveOil', qty: 1, unit: 'tablespoon' }
      ]
    }
  ];

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    dumbbell: '<path d="M6.5 6.5v11M3.5 9v5M17.5 6.5v11M20.5 9v5M6.5 12h11"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    map: '<path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3zM9 3v15M15 6v15"/>',
    apple: '<path d="M12 8c-1.2-1.4-3.2-1.6-4.6-.5C5.8 8.8 5.5 11.6 6.8 15c1.2 3.2 3.4 5 5.2 5 1.3 0 1.3-.7 2-.7s.7.7 2 .7c1.8 0 4-1.8 5.2-5 1.3-3.4 1-6.2-.6-7.5-1.4-1.1-3.4-.9-4.6.5-1-1.2-3-1.2-4 0z"/><path d="M12 8c0-2.5 1.5-4.5 4-5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 016.5 18H20v3H6.5A2.5 2.5 0 014 18.5zM8 7h8M8 11h6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3h.1a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9v.1a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6M12 2v3M19.5 6.5l1.5-1.5"/>',
    bell: '<path d="M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9zM10 21h4"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    chevronLeft: '<path d="M15 18l-6-6 6-6"/>',
    chevronRight: '<path d="M9 18l6-6-6-6"/>',
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowUpRight: '<path d="M7 17L17 7M8 7h9v9"/>',
    flame: '<path d="M12 22c4 0 7-2.7 7-7 0-3-2-5.5-4-7.5-.5 2-1.5 3-2.5 3.5C12.5 8 11 5 9 2 8.5 6 5 9 5 14c0 4.5 3 8 7 8z"/>',
    drop: '<path d="M12 2.7s7 7.4 7 12.1a7 7 0 01-14 0C5 10.1 12 2.7 12 2.7z"/>',
    moon: '<path d="M21 12.8A8.5 8.5 0 1111.2 3 6.6 6.6 0 0021 12.8z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    rotate: '<path d="M3 12a9 9 0 0115.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 01-15.5 6.3L3 16M3 21v-5h5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 11v6M14 11v6"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    cart: '<circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/><path d="M2 3h3l2.6 12.4a2 2 0 002 1.6h8.7a2 2 0 002-1.6L22 7H6"/>',
    sparkles: '<path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8zM5 2l.6 1.6L7 4.2l-1.4.6L5 6.5l-.6-1.7L3 4.2l1.4-.6z"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 00-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 000-7.8z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3"/>',
    sunrise: '<path d="M12 2v5M5.6 8.6l1.8 1.8M18.4 8.6l-1.8 1.8M2 18h20M2 22h20M8 18a4 4 0 018 0M2 14h3M19 14h3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    coffee: '<path d="M4 8h13v6a5 5 0 01-5 5H9a5 5 0 01-5-5zM17 9h2a3 3 0 010 6h-2M8 2v3M12 2v3"/>',
    utensils: '<path d="M4 3v7a2 2 0 004 0V3M6 3v18M15 3c-2 2-2 7 0 9v9M15 3c2 2 2 7 0 9"/>',
    scale: '<path d="M12 3v18M5 7h14M7 7l-4 8h8L7 7zM17 7l-4 8h8l-4-8z"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-6"/>',
    alert: '<path d="M10.3 3.9L1.9 18a2 2 0 001.7 3h16.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0zM12 9v4M12 17h.01"/>'
  };

  window.IRON_DATA = {
    PHASES,
    DIFFICULTY_LAYERS,
    EXERCISES,
    DAY_ORDER,
    DAYS,
    SCHEDULE,
    TRAINING_DAYS,
    HABITS,
    MEALS,
    PRICE_BOOK,
    DEFAULT_PLAN,
    ALTERNATIVES,
    ICONS
  };
})();
