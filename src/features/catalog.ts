export const catalog = [
  ['Push-up', 'Chest', 'Bodyweight', 'Bend your elbows, then press away from the floor.'],
  ['Bent-over row', 'Back', 'Dumbbells', 'Hinge forward and draw the weights toward your ribs.'],
  [
    'Overhead press',
    'Shoulders',
    'Dumbbells',
    'Press from shoulder height and lower with control.',
  ],
  ['Curl', 'Biceps', 'Dumbbells', 'Keep elbows near your sides as you bend your arms.'],
  ['Overhead extension', 'Triceps', 'Dumbbell', 'Extend your elbows from behind your head.'],
  ['Squat', 'Legs', 'Bodyweight', 'Bend knees and hips, then stand.'],
  ['Crunch', 'Core', 'Mat', 'Lift your shoulders slightly, then lower slowly.'],
  [
    'Jumping jack',
    'Full body',
    'Bodyweight',
    'Open your stance while lifting your arms, then return.',
  ],
  ['High knees', 'Cardio', 'Bodyweight', 'Alternate knee lifts at a comfortable pace.'],
].map(([name, group, equipment, instructions], index) => ({
  name,
  group,
  equipment,
  instructions,
  index,
  credit: 'Fitreak · illustrative diagram',
  video: '',
  still: '',
}))
// Head, shoulder, hip, elbow, wrist, knee, ankle and far limbs.
export const poses = [
  [
    '164 60 144 69 94 81 144 92 144 116 57 96 20 110',
    '164 93 144 97 94 100 122 109 144 116 57 105 20 110',
  ],
  [
    '136 28 122 44 83 65 122 70 122 96 97 91 84 118',
    '136 28 122 44 83 65 94 42 101 68 97 91 84 118',
  ],
  [
    '100 42 100 56 100 84 76 58 76 36 91 101 87 120 124 58 124 36 109 101 113 120',
    '100 42 100 56 100 84 94 33 94 11 91 101 87 120 106 33 106 11 109 101 113 120',
  ],
  ['95 20 95 36 95 73 98 58 101 80 95 97 95 120', '95 20 95 36 95 73 98 58 110 39 95 97 95 120'],
  [
    '100 40 100 55 100 83 90 33 78 50 100 101 100 120',
    '100 40 100 55 100 83 90 33 91 12 100 101 100 120',
  ],
  [
    '100 19 100 35 100 72 118 44 137 49 100 96 100 120',
    '108 52 96 64 70 90 116 64 136 64 102 88 100 120',
  ],
  [
    '30 98 49 105 99 108 71 96 92 86 124 81 150 110',
    '45 76 58 91 99 108 78 83 99 75 124 81 150 110',
  ],
  [
    '100 38 100 53 100 82 91 73 89 93 96 101 95 120 109 73 111 93 104 101 105 120',
    '100 28 100 43 100 72 80 32 68 13 80 91 61 110 120 32 132 13 120 91 139 110',
  ],
  [
    '100 17 100 33 100 70 80 44 84 65 130 67 127 96 116 49 133 40 95 95 90 120',
    '100 17 100 33 100 70 116 49 133 40 95 95 90 120 80 44 84 65 130 67 127 96',
  ],
]
