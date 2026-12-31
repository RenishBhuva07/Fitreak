export type EquipmentProp =
  | 'none'
  | 'barbell'
  | 'dumbbell'
  | 'kettlebell'
  | 'cable'
  | 'machine'
  | 'bench'
  | 'bar'
  | 'band'
  | 'treadmill'

export interface ExerciseGuidance {
  startPosition: string
  execution: string
  breathing: string
  mistakes: string[]
  safety?: string
}

export interface ExerciseAttribution {
  source: string
  creator: string
  license: string
  note: string
}

export interface CatalogExercise {
  id: string
  name: string
  group: string
  primaryMuscles: string[]
  secondaryMuscles: string[]
  equipment: string
  prop: EquipmentProp
  trackingKind: 'strength' | 'bodyweight' | 'run'
  instructions: string
  guidance: ExerciseGuidance
  index: number
  credit: string
  attribution: ExerciseAttribution
  video: string
  still: string
}

type RawExercise = {
  id: string
  name: string
  group: string
  primaryMuscles: string[]
  secondaryMuscles: string[]
  equipment: string
  prop: EquipmentProp
  trackingKind: 'strength' | 'bodyweight' | 'run'
  instructions: string
  guidance: ExerciseGuidance
  poseIndex: number
}

const RAW_EXERCISES: RawExercise[] = [
  // --- 22 Starter Routine Movements ---
  {
    id: 'front-squat',
    name: 'Front Squat',
    group: 'Legs',
    primaryMuscles: ['Quadriceps', 'Glutes'],
    secondaryMuscles: ['Core', 'Upper back'],
    equipment: 'Barbell',
    prop: 'barbell',
    trackingKind: 'strength',
    instructions: 'Rack the bar across your front shoulders, keep elbows high, squat and drive up.',
    guidance: {
      startPosition: 'Stand shoulder-width apart with the barbell resting across your front delts and elbows lifted.',
      execution: 'Brace your torso, sit hips back and down until thighs are at least parallel, then press through mid-foot to stand.',
      breathing: 'Inhale before descending, hold brace through the bottom, exhale near the top.',
      mistakes: ['Dropping elbows forward', 'Rounding the upper back', 'Heels lifting off the floor'],
      safety: 'Use safety pins in a squat rack and choose a load you can rack and unrack with control.',
    },
    poseIndex: 5,
  },
  {
    id: 'barbell-reverse-lunge',
    name: 'Barbell Reverse Lunge',
    group: 'Legs',
    primaryMuscles: ['Quadriceps', 'Glutes'],
    secondaryMuscles: ['Hamstrings', 'Core'],
    equipment: 'Barbell',
    prop: 'barbell',
    trackingKind: 'strength',
    instructions: 'Step one foot back into a controlled lunge, then drive through the front heel.',
    guidance: {
      startPosition: 'Rest the barbell securely across your upper back with feet hip-width apart.',
      execution: 'Step one foot backward, lower both knees toward 90 degrees while keeping torso upright, then press back to standing.',
      breathing: 'Inhale as you step back and lower; exhale as you drive forward to the start.',
      mistakes: ['Front knee caving inward', 'Taking too narrow a stance', 'Slamming the rear knee into the floor'],
    },
    poseIndex: 9,
  },
  {
    id: 'glute-bridge',
    name: 'Glute Bridge',
    group: 'Legs',
    primaryMuscles: ['Glutes'],
    secondaryMuscles: ['Hamstrings', 'Core'],
    equipment: 'Bodyweight',
    prop: 'none',
    trackingKind: 'bodyweight',
    instructions: 'Drive through your heels to lift hips until shoulders, hips, and knees align.',
    guidance: {
      startPosition: 'Lie on your back with knees bent, feet flat hip-width apart, and arms at your sides.',
      execution: 'Press through your heels and squeeze glutes to raise your hips, pause briefly, then lower with control.',
      breathing: 'Exhale as you lift your hips; inhale as you lower back to the floor.',
      mistakes: ['Overarching the lower back at the top', 'Pushing through toes instead of heels'],
    },
    poseIndex: 10,
  },
  {
    id: 'side-lying-lateral-raise',
    name: 'Side-Lying Lateral Raise',
    group: 'Shoulders',
    primaryMuscles: ['Lateral deltoids'],
    secondaryMuscles: ['Rotator cuff', 'Upper trapezius'],
    equipment: 'Dumbbell',
    prop: 'dumbbell',
    trackingKind: 'strength',
    instructions: 'Lie on your side and raise the dumbbell in an arc to shoulder height with control.',
    guidance: {
      startPosition: 'Lie on your side on a bench or mat holding a light dumbbell in your top hand.',
      execution: 'With a slight elbow bend, lift the dumbbell smoothly until your arm is vertical or aligned with your shoulder, then lower slowly.',
      breathing: 'Exhale while raising the dumbbell; inhale on the controlled descent.',
      mistakes: ['Swinging the torso for momentum', 'Shrugging the shoulder toward the ear'],
    },
    poseIndex: 11,
  },
  {
    id: 'ez-bar-upright-row',
    name: 'EZ-Bar Upright Row',
    group: 'Shoulders',
    primaryMuscles: ['Lateral deltoids', 'Upper trapezius'],
    secondaryMuscles: ['Biceps', 'Anterior deltoids'],
    equipment: 'EZ-Bar',
    prop: 'barbell',
    trackingKind: 'strength',
    instructions: 'Lead with your elbows to pull the EZ-bar along your torso to chest height.',
    guidance: {
      startPosition: 'Stand tall holding an EZ-bar with a shoulder-width overhand grip in front of your thighs.',
      execution: 'Pull the bar vertically close to your body by driving elbows out and up to mid-chest height, then lower slowly.',
      breathing: 'Exhale during the pull; inhale as you lower the bar.',
      mistakes: ['Pulling elbows higher than comfortable shoulder range', 'Leaning back to swing the bar'],
      safety: 'Stop at chest height or any comfortable range if you feel shoulder pinching.',
    },
    poseIndex: 12,
  },
  {
    id: 'treadmill-run',
    name: 'Treadmill Run',
    group: 'Cardio',
    primaryMuscles: ['Quadriceps', 'Hamstrings', 'Calves'],
    secondaryMuscles: ['Glutes', 'Core'],
    equipment: 'Treadmill',
    prop: 'treadmill',
    trackingKind: 'run',
    instructions: 'Maintain an upright posture, quick cadence, and relaxed arm swing.',
    guidance: {
      startPosition: 'Stand tall near the center of the treadmill belt with shoulders relaxed and gaze forward.',
      execution: 'Land softly under your center of mass, drive arms forward and back, and keep a steady breathing rhythm.',
      breathing: 'Use a steady, rhythmic inhale-exhale cadence matched to your pace.',
      mistakes: ['Overstriding ahead of your hips', 'Holding onto the console rails while running'],
      safety: 'Attach the safety clip before starting and adjust speed gradually.',
    },
    poseIndex: 8,
  },
  {
    id: 'reverse-grip-lat-pulldown',
    name: 'Reverse Grip Lat Pulldown',
    group: 'Back',
    primaryMuscles: ['Latissimus dorsi'],
    secondaryMuscles: ['Biceps', 'Rhomboids'],
    equipment: 'Cable machine',
    prop: 'cable',
    trackingKind: 'strength',
    instructions: 'Grip underhand shoulder-width and pull the bar down to your upper chest.',
    guidance: {
      startPosition: 'Sit secured under the thigh pads, holding the bar with a shoulder-width supinated (palms-facing-you) grip.',
      execution: 'Draw your shoulder blades down and pull elbows toward your ribs until the bar reaches your upper chest, then extend slowly.',
      breathing: 'Exhale as you pull down; inhale as you return the bar overhead.',
      mistakes: ['Leaning far back to use body weight', 'Letting shoulders shrug up at the top without control'],
    },
    poseIndex: 13,
  },
  {
    id: 'bent-over-dumbbell-row',
    name: 'Bent-Over Dumbbell Row',
    group: 'Back',
    primaryMuscles: ['Latissimus dorsi', 'Rhomboids'],
    secondaryMuscles: ['Biceps', 'Posterior deltoids', 'Core'],
    equipment: 'Dumbbells',
    prop: 'dumbbell',
    trackingKind: 'strength',
    instructions: 'Hinge at the hips with a flat back and row the dumbbells toward your ribs.',
    guidance: {
      startPosition: 'Stand hip-width apart, hinge hips back about 45 degrees with knees softly bent, dumbbells hanging under shoulders.',
      execution: 'Pull elbows back toward your hips, squeezing shoulder blades together, then lower under control.',
      breathing: 'Exhale as you row up; inhale as you lower.',
      mistakes: ['Rounding the lower back', 'Jerking the torso upright during each rep'],
    },
    poseIndex: 1,
  },
  {
    id: 'kneeling-cable-row',
    name: 'Kneeling Cable Row',
    group: 'Back',
    primaryMuscles: ['Rhomboids', 'Latissimus dorsi'],
    secondaryMuscles: ['Biceps', 'Core'],
    equipment: 'Cable machine',
    prop: 'cable',
    trackingKind: 'strength',
    instructions: 'Brace your core on one or both knees and row the handle to your lower ribs.',
    guidance: {
      startPosition: 'Kneel facing the cable stack with torso tall and arms extended holding the cable attachment.',
      execution: 'Pull your elbows straight back past your torso while keeping shoulders down, pause, then extend smoothly.',
      breathing: 'Exhale on the pull; inhale on the return.',
      mistakes: ['Shrugging shoulders up toward ears', 'Twisting or leaning back excessively'],
    },
    poseIndex: 14,
  },
  {
    id: 'dumbbell-biceps-curl',
    name: 'Dumbbell Biceps Curl',
    group: 'Biceps',
    primaryMuscles: ['Biceps brachii'],
    secondaryMuscles: ['Brachialis', 'Forearms'],
    equipment: 'Dumbbells',
    prop: 'dumbbell',
    trackingKind: 'strength',
    instructions: 'Keep elbows pinned near your sides and curl the weights toward your shoulders.',
    guidance: {
      startPosition: 'Stand tall holding dumbbells at your sides with palms facing forward.',
      execution: 'Bend at the elbows to curl the dumbbells up without swinging your torso, then lower fully under control.',
      breathing: 'Exhale as you curl up; inhale as you lower.',
      mistakes: ['Swinging hips or lower back', 'Letting elbows drift far forward'],
    },
    poseIndex: 3,
  },
  {
    id: 'cross-body-hammer-curl',
    name: 'Cross Body Hammer Curl',
    group: 'Biceps',
    primaryMuscles: ['Brachialis', 'Biceps brachii'],
    secondaryMuscles: ['Brachioradialis', 'Forearms'],
    equipment: 'Dumbbells',
    prop: 'dumbbell',
    trackingKind: 'strength',
    instructions: 'Keep a neutral thumb-up grip and curl one dumbbell across your chest at a time.',
    guidance: {
      startPosition: 'Stand upright holding dumbbells at your sides with palms facing your thighs.',
      execution: 'Curl one dumbbell diagonally across your torso toward the opposite shoulder, lower with control, then alternate.',
      breathing: 'Exhale on the curl; inhale on the descent.',
      mistakes: ['Rotating the wrist into a standard curl', 'Twisting the torso to lift heavier weight'],
    },
    poseIndex: 3,
  },
  {
    id: 'incline-dumbbell-press',
    name: 'Incline Dumbbell Press',
    group: 'Chest',
    primaryMuscles: ['Upper pectorals'],
    secondaryMuscles: ['Anterior deltoids', 'Triceps'],
    equipment: 'Dumbbells & incline bench',
    prop: 'bench',
    trackingKind: 'strength',
    instructions: 'Press dumbbells up from upper-chest level on a 30–45° incline bench.',
    guidance: {
      startPosition: 'Set bench to 30–45 degrees, plant feet firmly, and hold dumbbells just outside your upper chest with wrists stacked.',
      execution: 'Press the weights upward until arms are extended without locking hard, then lower elbows at roughly 45° to your torso.',
      breathing: 'Inhale as you lower; exhale as you press up.',
      mistakes: ['Flaring elbows straight out to 90 degrees', 'Bouncing dumbbells off the chest'],
    },
    poseIndex: 15,
  },
  {
    id: 'machine-chest-fly',
    name: 'Machine Chest Fly',
    group: 'Chest',
    primaryMuscles: ['Pectoralis major'],
    secondaryMuscles: ['Anterior deltoids'],
    equipment: 'Chest fly machine',
    prop: 'machine',
    trackingKind: 'strength',
    instructions: 'Keep a soft elbow bend and bring the handles together in front of your chest.',
    guidance: {
      startPosition: 'Adjust seat height so handles align with mid-chest; keep shoulder blades pressed into the pad.',
      execution: 'Sweep arms inward in a wide arc until handles nearly meet, pause briefly, then open back with control.',
      breathing: 'Exhale as you bring handles together; inhale as you open.',
      mistakes: ['Letting shoulders roll forward off the pad', 'Overstretching behind the torso'],
    },
    poseIndex: 16,
  },
  {
    id: 'decline-dumbbell-fly',
    name: 'Decline Dumbbell Fly',
    group: 'Chest',
    primaryMuscles: ['Lower pectorals'],
    secondaryMuscles: ['Anterior deltoids'],
    equipment: 'Dumbbells & decline bench',
    prop: 'bench',
    trackingKind: 'strength',
    instructions: 'Open arms wide with a soft elbow bend, then hug the weights back over lower chest.',
    guidance: {
      startPosition: 'Secure feet on a decline bench and hold dumbbells above your lower chest with palms facing inward.',
      execution: 'Maintain a slight elbow bend as you lower dumbbells out to the sides until you feel a comfortable chest stretch, then return along the same arc.',
      breathing: 'Inhale as you open your arms; exhale as you bring them back together.',
      mistakes: ['Straightening elbows completely', 'Lowering weights below shoulder comfort'],
    },
    poseIndex: 15,
  },
  {
    id: 'single-arm-tricep-pushdown',
    name: 'Single Arm Tricep Pushdown',
    group: 'Triceps',
    primaryMuscles: ['Triceps brachii'],
    secondaryMuscles: ['Forearms'],
    equipment: 'Cable machine',
    prop: 'cable',
    trackingKind: 'strength',
    instructions: 'Pin your upper arm to your side and extend your elbow straight down.',
    guidance: {
      startPosition: 'Stand facing a high cable pulley holding a single handle, upper arm tucked close to your ribs.',
      execution: 'Press the handle downward by extending only at the elbow until your arm is straight, then bend smoothly back to 90+ degrees.',
      breathing: 'Exhale on the pushdown; inhale as the handle rises.',
      mistakes: ['Letting the elbow drift forward or outward', 'Leaning body weight over the handle'],
    },
    poseIndex: 17,
  },
  {
    id: 'smith-machine-front-squat',
    name: 'Smith Machine Front Squat',
    group: 'Legs',
    primaryMuscles: ['Quadriceps', 'Glutes'],
    secondaryMuscles: ['Core'],
    equipment: 'Smith machine',
    prop: 'machine',
    trackingKind: 'strength',
    instructions: 'Position feet slightly ahead of the bar, squat straight down, and drive up.',
    guidance: {
      startPosition: 'Rest the Smith bar across your front shoulders with feet shoulder-width apart and slightly forward of the bar path.',
      execution: 'Unlatch the bar, sit straight down with an upright torso, then drive through your feet to stand.',
      breathing: 'Inhale before descending; exhale as you press up.',
      mistakes: ['Placing feet too far behind the bar', 'Collapsing the chest forward'],
      safety: 'Set the machine safety stops before beginning your set.',
    },
    poseIndex: 5,
  },
  {
    id: 'single-leg-box-squat',
    name: 'Single-Leg Box Squat',
    group: 'Legs',
    primaryMuscles: ['Quadriceps', 'Glutes'],
    secondaryMuscles: ['Core', 'Hip stabilizers'],
    equipment: 'Box or bench',
    prop: 'bench',
    trackingKind: 'bodyweight',
    instructions: 'Balance on one leg, tap the box softly with your hips, and stand back up.',
    guidance: {
      startPosition: 'Stand in front of a sturdy box or bench with one foot planted and the other slightly lifted forward.',
      execution: 'Push hips back and bend the standing knee to lightly touch the box without plopping, then drive through the planted foot to stand.',
      breathing: 'Inhale as you lower; exhale as you press up.',
      mistakes: ['Dropping onto the box without control', 'Letting the standing knee collapse inward'],
    },
    poseIndex: 5,
  },
  {
    id: 'banded-lateral-walk',
    name: 'Banded Lateral Walk',
    group: 'Legs',
    primaryMuscles: ['Gluteus medius'],
    secondaryMuscles: ['Gluteus maximus', 'Quadriceps'],
    equipment: 'Resistance band',
    prop: 'band',
    trackingKind: 'bodyweight',
    instructions: 'Hold a quarter-squat and step sideways while keeping tension on the band.',
    guidance: {
      startPosition: 'Place a loop band above knees or around ankles, hinge slightly into an athletic quarter-squat.',
      execution: 'Step sideways with the lead foot, then follow with the trailing foot while keeping constant band tension and level hips.',
      breathing: 'Breathe steadily throughout the steps.',
      mistakes: ['Standing completely upright between steps', 'Letting knees cave inward'],
    },
    poseIndex: 18,
  },
  {
    id: 'pull-up',
    name: 'Pull-Up',
    group: 'Back',
    primaryMuscles: ['Latissimus dorsi'],
    secondaryMuscles: ['Biceps', 'Rhomboids', 'Core'],
    equipment: 'Pull-up bar',
    prop: 'bar',
    trackingKind: 'bodyweight',
    instructions: 'Pull your chest toward the bar by driving elbows down, then lower fully.',
    guidance: {
      startPosition: 'Hang from a pull-up bar with an overhand grip slightly wider than shoulders and core braced.',
      execution: 'Depress your shoulder blades and pull until your chin clears the bar, then lower smoothly to a controlled hang.',
      breathing: 'Exhale as you pull up; inhale on the descent.',
      mistakes: ['Kipping or swinging legs', 'Stopping short of full arm extension at the bottom'],
    },
    poseIndex: 19,
  },
  {
    id: 'one-arm-kettlebell-row',
    name: 'One Arm Kettlebell Row',
    group: 'Back',
    primaryMuscles: ['Latissimus dorsi', 'Rhomboids'],
    secondaryMuscles: ['Biceps', 'Core'],
    equipment: 'Kettlebell & bench',
    prop: 'kettlebell',
    trackingKind: 'strength',
    instructions: 'Brace one hand on a bench and row the kettlebell toward your hip.',
    guidance: {
      startPosition: 'Place one hand and knee (or staggered stance) on a bench with your back flat, holding a kettlebell in the free hand.',
      execution: 'Pull the kettlebell up toward your hip crease without twisting your torso, then lower smoothly.',
      breathing: 'Exhale as you row; inhale as you lower.',
      mistakes: ['Rotating the torso to yank the weight', 'Rounding the upper back'],
    },
    poseIndex: 1,
  },
  {
    id: 'incline-dumbbell-curl',
    name: 'Incline Dumbbell Curl',
    group: 'Biceps',
    primaryMuscles: ['Biceps brachii (long head)'],
    secondaryMuscles: ['Brachialis', 'Forearms'],
    equipment: 'Dumbbells & incline bench',
    prop: 'bench',
    trackingKind: 'strength',
    instructions: 'Let arms hang behind your torso on an incline bench and curl without swinging.',
    guidance: {
      startPosition: 'Lie back against a 45–60° incline bench with arms hanging straight down toward the floor.',
      execution: 'Keep upper arms still as you curl both dumbbells up toward shoulders, then lower slowly to full extension.',
      breathing: 'Exhale as you curl; inhale as you lower.',
      mistakes: ['Pulling elbows forward during the curl', 'Lifting shoulders off the bench'],
    },
    poseIndex: 3,
  },
  {
    id: 'concentration-curl',
    name: 'Concentration Curl',
    group: 'Biceps',
    primaryMuscles: ['Biceps brachii'],
    secondaryMuscles: ['Brachialis'],
    equipment: 'Dumbbell & bench',
    prop: 'dumbbell',
    trackingKind: 'strength',
    instructions: 'Brace your upper arm against your inner thigh and curl cleanly.',
    guidance: {
      startPosition: 'Sit on a bench with legs wide, brace the back of your working upper arm against your inner thigh.',
      execution: 'Curl the dumbbell smoothly toward your shoulder without moving your upper arm, then lower under full control.',
      breathing: 'Exhale as you curl; inhale on the descent.',
      mistakes: ['Using shoulder swing to start the rep', 'Bouncing off the bottom'],
    },
    poseIndex: 3,
  },

  // --- 9 Legacy Catalog Exercises ---
  {
    id: 'push-up',
    name: 'Push-up',
    group: 'Chest',
    primaryMuscles: ['Pectoralis major'],
    secondaryMuscles: ['Triceps', 'Anterior deltoids', 'Core'],
    equipment: 'Bodyweight',
    prop: 'none',
    trackingKind: 'bodyweight',
    instructions: 'Bend your elbows, then press away from the floor.',
    guidance: {
      startPosition: 'Start in a high plank with hands slightly wider than shoulders and body in a straight line.',
      execution: 'Lower chest toward the floor with elbows angled ~45° back, then press evenly away to plank.',
      breathing: 'Inhale as you lower; exhale as you press up.',
      mistakes: ['Letting hips sag', 'Flaring elbows straight out'],
    },
    poseIndex: 0,
  },
  {
    id: 'bent-over-row',
    name: 'Bent-over row',
    group: 'Back',
    primaryMuscles: ['Latissimus dorsi', 'Rhomboids'],
    secondaryMuscles: ['Biceps', 'Core'],
    equipment: 'Dumbbells',
    prop: 'dumbbell',
    trackingKind: 'strength',
    instructions: 'Hinge forward and draw the weights toward your ribs.',
    guidance: {
      startPosition: 'Hinge at the hips with a flat back and dumbbells hanging below shoulders.',
      execution: 'Row elbows back toward your ribs, pause, and lower under control.',
      breathing: 'Exhale on the pull; inhale on the descent.',
      mistakes: ['Rounding the lower back', 'Using torso momentum'],
    },
    poseIndex: 1,
  },
  {
    id: 'overhead-press',
    name: 'Overhead press',
    group: 'Shoulders',
    primaryMuscles: ['Anterior deltoids', 'Lateral deltoids'],
    secondaryMuscles: ['Triceps', 'Core'],
    equipment: 'Dumbbells',
    prop: 'dumbbell',
    trackingKind: 'strength',
    instructions: 'Press from shoulder height and lower with control.',
    guidance: {
      startPosition: 'Stand tall with dumbbells at shoulder height and ribs stacked over hips.',
      execution: 'Press weights straight overhead until arms extend, then lower smoothly to shoulders.',
      breathing: 'Exhale as you press; inhale as you lower.',
      mistakes: ['Arching the lower back', 'Pressing weights forward instead of overhead'],
    },
    poseIndex: 2,
  },
  {
    id: 'curl',
    name: 'Curl',
    group: 'Biceps',
    primaryMuscles: ['Biceps brachii'],
    secondaryMuscles: ['Forearms'],
    equipment: 'Dumbbells',
    prop: 'dumbbell',
    trackingKind: 'strength',
    instructions: 'Keep elbows near your sides as you bend your arms.',
    guidance: {
      startPosition: 'Stand upright holding dumbbells at your sides.',
      execution: 'Curl weights toward shoulders without swinging, then lower slowly.',
      breathing: 'Exhale on the curl; inhale on the return.',
      mistakes: ['Swinging the torso', 'Cutting the range of motion short'],
    },
    poseIndex: 3,
  },
  {
    id: 'overhead-extension',
    name: 'Overhead extension',
    group: 'Triceps',
    primaryMuscles: ['Triceps brachii'],
    secondaryMuscles: ['Core'],
    equipment: 'Dumbbell',
    prop: 'dumbbell',
    trackingKind: 'strength',
    instructions: 'Extend your elbows from behind your head.',
    guidance: {
      startPosition: 'Hold a dumbbell overhead with both hands and elbows pointing forward/up.',
      execution: 'Lower the dumbbell behind your head by bending elbows, then extend back overhead.',
      breathing: 'Inhale as you lower; exhale as you extend.',
      mistakes: ['Flaring elbows wide', 'Arching the lower back'],
    },
    poseIndex: 4,
  },
  {
    id: 'squat',
    name: 'Squat',
    group: 'Legs',
    primaryMuscles: ['Quadriceps', 'Glutes'],
    secondaryMuscles: ['Core'],
    equipment: 'Bodyweight',
    prop: 'none',
    trackingKind: 'bodyweight',
    instructions: 'Bend knees and hips, then stand.',
    guidance: {
      startPosition: 'Stand shoulder-width apart with toes slightly turned out.',
      execution: 'Sit hips back and down while keeping chest tall, then press through whole foot to stand.',
      breathing: 'Inhale on the descent; exhale on the ascent.',
      mistakes: ['Knees collapsing inward', 'Heels lifting off the floor'],
    },
    poseIndex: 5,
  },
  {
    id: 'crunch',
    name: 'Crunch',
    group: 'Core',
    primaryMuscles: ['Rectus abdominis'],
    secondaryMuscles: ['Obliques'],
    equipment: 'Mat',
    prop: 'none',
    trackingKind: 'bodyweight',
    instructions: 'Lift your shoulders slightly, then lower slowly.',
    guidance: {
      startPosition: 'Lie on your back with knees bent and hands lightly behind your head or across your chest.',
      execution: 'Curl your ribcage toward your pelvis lifting shoulder blades off the mat, then lower slowly.',
      breathing: 'Exhale as you curl up; inhale as you lower.',
      mistakes: ['Pulling on the neck with your hands', 'Using momentum'],
    },
    poseIndex: 6,
  },
  {
    id: 'jumping-jack',
    name: 'Jumping jack',
    group: 'Full body',
    primaryMuscles: ['Calves', 'Deltoids'],
    secondaryMuscles: ['Quadriceps', 'Core'],
    equipment: 'Bodyweight',
    prop: 'none',
    trackingKind: 'bodyweight',
    instructions: 'Open your stance while lifting your arms, then return.',
    guidance: {
      startPosition: 'Stand tall with feet together and arms at your sides.',
      execution: 'Jump feet wide while sweeping arms overhead, then jump back to start softly.',
      breathing: 'Keep a steady, rhythmic breath.',
      mistakes: ['Landing heavy on straight knees'],
    },
    poseIndex: 7,
  },
  {
    id: 'high-knees',
    name: 'High knees',
    group: 'Cardio',
    primaryMuscles: ['Hip flexors', 'Quadriceps', 'Calves'],
    secondaryMuscles: ['Core'],
    equipment: 'Bodyweight',
    prop: 'none',
    trackingKind: 'bodyweight',
    instructions: 'Alternate knee lifts at a comfortable pace.',
    guidance: {
      startPosition: 'Stand tall with feet hip-width apart and arms bent at 90 degrees.',
      execution: 'Drive one knee up to hip height while pumping the opposite arm, alternating quickly.',
      breathing: 'Breathe rhythmically throughout.',
      mistakes: ['Leaning far backward', 'Landing flat-footed'],
    },
    poseIndex: 8,
  },
]

export const catalog: CatalogExercise[] = RAW_EXERCISES.map((item) => ({
  id: item.id,
  name: item.name,
  group: item.group,
  primaryMuscles: item.primaryMuscles,
  secondaryMuscles: item.secondaryMuscles,
  equipment: item.equipment,
  prop: item.prop,
  trackingKind: item.trackingKind,
  instructions: item.instructions,
  guidance: item.guidance,
  index: item.poseIndex,
  credit: 'Fitreak Original · illustrative diagram',
  attribution: {
    source: 'Fitreak Original',
    creator: 'Fitreak',
    license: 'Project-controlled',
    note: 'Original schematic anatomical key-pose vector illustration.',
  },
  video: '',
  still: '',
}))

export function findCatalogExercise(name: string): CatalogExercise | undefined {
  return catalog.find((x) => x.name === name)
}

// Head, shoulder, hip, elbow, wrist, knee, ankle and far limbs.
export const poses = [
  // 0: Push-up
  [
    '164 60 144 69 94 81 144 92 144 116 57 96 20 110',
    '164 93 144 97 94 100 122 109 144 116 57 105 20 110',
  ],
  // 1: Bent-over row
  [
    '136 28 122 44 83 65 122 70 122 96 97 91 84 118',
    '136 28 122 44 83 65 94 42 101 68 97 91 84 118',
  ],
  // 2: Overhead press
  [
    '100 42 100 56 100 84 76 58 76 36 91 101 87 120 124 58 124 36 109 101 113 120',
    '100 42 100 56 100 84 94 33 94 11 91 101 87 120 106 33 106 11 109 101 113 120',
  ],
  // 3: Biceps curl
  ['95 20 95 36 95 73 98 58 101 80 95 97 95 120', '95 20 95 36 95 73 98 58 110 39 95 97 95 120'],
  // 4: Overhead extension
  [
    '100 40 100 55 100 83 90 33 78 50 100 101 100 120',
    '100 40 100 55 100 83 90 33 91 12 100 101 100 120',
  ],
  // 5: Squat / Front squat
  [
    '100 19 100 35 100 72 118 44 137 49 100 96 100 120',
    '108 52 96 64 70 90 116 64 136 64 102 88 100 120',
  ],
  // 6: Crunch
  [
    '30 98 49 105 99 108 71 96 92 86 124 81 150 110',
    '45 76 58 91 99 108 78 83 99 75 124 81 150 110',
  ],
  // 7: Jumping jack
  [
    '100 38 100 53 100 82 91 73 89 93 96 101 95 120 109 73 111 93 104 101 105 120',
    '100 28 100 43 100 72 80 32 68 13 80 91 61 110 120 32 132 13 120 91 139 110',
  ],
  // 8: Run / High knees
  [
    '100 17 100 33 100 70 80 44 84 65 130 67 127 96 116 49 133 40 95 95 90 120',
    '100 17 100 33 100 70 116 49 133 40 95 95 90 120 80 44 84 65 130 67 127 96',
  ],
  // 9: Reverse lunge
  [
    '100 20 100 36 100 72 110 52 105 70 100 96 100 120 90 52 95 70 96 96 96 120',
    '112 36 110 52 104 82 120 66 115 84 126 94 126 120 98 66 95 84 78 108 62 120',
  ],
  // 10: Glute bridge
  [
    '42 108 58 108 100 112 72 114 96 118 128 88 148 118',
    '42 108 58 108 100 78 72 114 96 118 128 84 148 118',
  ],
  // 11: Side-lying lateral raise
  [
    '46 96 66 104 114 110 82 102 102 106 144 112 172 114',
    '46 96 66 104 114 110 68 78 68 50 144 112 172 114',
  ],
  // 12: Upright row
  [
    '100 22 100 38 100 74 86 58 90 78 94 98 92 120 114 58 110 78 106 98 108 120',
    '100 22 100 38 100 74 72 38 88 50 94 98 92 120 128 38 112 50 106 98 108 120',
  ],
  // 13: Lat pulldown
  [
    '100 34 100 50 100 84 76 26 78 12 118 90 118 120 124 26 122 12 82 90 82 120',
    '100 34 100 50 100 84 74 62 84 44 118 90 118 120 126 62 116 44 82 90 82 120',
  ],
  // 14: Kneeling cable row
  [
    '86 38 92 54 96 86 118 54 146 54 96 114 68 118',
    '86 38 92 54 96 86 72 64 96 62 96 114 68 118',
  ],
  // 15: Incline/Decline dumbbell press & fly
  [
    '54 66 70 78 108 98 76 62 84 44 134 94 152 118',
    '54 66 70 78 108 98 78 44 82 22 134 94 152 118',
  ],
  // 16: Machine chest fly
  [
    '96 32 96 48 96 84 72 52 60 52 114 90 114 120 120 52 132 52 80 90 80 120',
    '96 32 96 48 96 84 82 52 94 52 114 90 114 120 110 52 98 52 80 90 80 120',
  ],
  // 17: Single arm tricep pushdown
  [
    '92 22 92 38 92 74 96 56 116 54 90 98 88 120',
    '92 22 92 38 92 74 96 56 98 80 90 98 88 120',
  ],
  // 18: Banded lateral walk
  [
    '100 24 100 40 100 76 88 54 88 70 92 98 92 120 112 54 112 70 108 98 108 120',
    '100 24 100 40 100 76 88 54 88 70 80 98 74 120 112 54 112 70 120 98 126 120',
  ],
  // 19: Pull-up
  [
    '100 32 100 48 100 80 78 24 80 10 95 100 95 120 122 24 120 10 105 100 105 120',
    '100 18 100 34 100 66 74 44 80 10 95 86 95 106 126 44 120 10 105 86 105 106',
  ],
]
