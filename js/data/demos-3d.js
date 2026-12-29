// Démos 3D : chaque mouvement de Pilier vers un clip de talktofit-3d-exercises (MIT).
// parts vide = pas de bonne correspondance (none = la raison, pour l’équipe). muscles = [nom, intensité de 0 à 1].
// Un nouveau clip doit aussi être copié dans demo3d/data/ avec ses corps et son matériel ; tests/demos-3d.mjs le vérifie.
export const DEMOS = {
 "source": {
  "repo": "https://github.com/cihataykas/talktofit-3d-exercises",
  "commit": "f28f0b3",
  "license": "MIT"
 },
 "model": {
  "homme": "male",
  "fille": "female"
 },
 "exercises": {
  "goblet": {
   "parts": [
    {
     "clip": "dumbbell-goblet-squat"
    }
   ]
  },
  "row": {
   "parts": [
    {
     "clip": "dumbbell-row-unilateral"
    }
   ],
   "note": "Dans la démo, l’autre main s’appuie sur la cuisse. Toi, appuie-la sur une chaise ou un banc."
  },
  "rdl": {
   "parts": [
    {
     "clip": "dumbbell-stiff-leg-deadlift"
    }
   ],
   "note": "La démo a les jambes presque droites. Garde les genoux à peine pliés et arrête-toi au milieu des tibias."
  },
  "press": {
   "parts": [
    {
     "clip": "dumbbell-seated-overhead-press"
    }
   ]
  },
  "lunge": {
   "parts": [
    {
     "clip": "dumbbell-reverse-lunge"
    }
   ]
  },
  "floor": {
   "parts": [
    {
     "clip": "floor-press"
    }
   ]
  },
  "bridge": {
   "parts": [
    {
     "clip": "glute-bridge"
    }
   ],
   "note": "La démo est sans poids. Toi, pose ton haltère sur les hanches."
  },
  "plank": {
   "parts": [
    {
     "clip": "front-plank-on-elbows",
     "label": "Planche"
    },
    {
     "clip": "bird-dog",
     "label": "Quatre pattes"
    }
   ]
  },
  "plank-soft": {
   "parts": [
    {
     "clip": "bird-dog"
    }
   ]
  },
  "walk-w": {
   "parts": [],
   "none": "Aucun pas de marche sur place dans le catalogue."
  },
  "mobility": {
   "parts": [
    {
     "clip": "arm-circles-front-back",
     "label": "Bras"
    },
    {
     "clip": "cat-camel",
     "label": "Dos"
    }
   ],
   "note": "Pas de démo 3D pour les cercles de hanches."
  },
  "bw-squat": {
   "parts": [
    {
     "clip": "bodyweight-squat"
    }
   ],
   "note": "La démo descend bas. Pour l’échauffement, descends seulement comme pour t’asseoir."
  },
  "wall-push": {
   "parts": [],
   "none": "Aucune pompe au mur dans le catalogue."
  },
  "hinge": {
   "parts": [
    {
     "clip": "bodyweight-deadlift"
    }
   ]
  },
  "bridge-act": {
   "parts": [
    {
     "clip": "glute-bridge"
    }
   ]
  },
  "knight-w": {
   "parts": [
    {
     "clip": "half-kneeling-hip-flexor-rock"
    }
   ]
  },
  "quads": {
   "parts": [],
   "none": "Aucun étirement du devant de la cuisse dans le catalogue."
  },
  "hams": {
   "parts": [],
   "none": "Seulement des étirements avec sangles de suspension."
  },
  "back": {
   "parts": [],
   "none": "Aucun étirement du haut du dos, mains jointes devant."
  },
  "shoulders": {
   "parts": [],
   "none": "Aucun étirement bras croisé ni main derrière la tête."
  },
  "chest": {
   "parts": [],
   "none": "Aucun étirement de la poitrine dans un cadre de porte."
  },
  "flexors": {
   "parts": [
    {
     "clip": "half-kneeling-hip-flexor-rock"
    }
   ],
   "note": "La démo bouge doucement. Pour t’étirer, garde la position 20 secondes par côté."
  },
  "hips": {
   "parts": [],
   "none": "Aucun étirement des fesses couché, jambe croisée."
  },
  "biceps": {
   "parts": [
    {
     "clip": "dumbbell-curl"
    }
   ]
  },
  "triceps": {
   "parts": [
    {
     "clip": "dumbbell-seated-overhead-tricep-extension"
    }
   ]
  },
  "lateral": {
   "parts": [
    {
     "clip": "dumbbell-lateral-raise"
    }
   ]
  },
  "rise": {
   "parts": [],
   "none": "Aucun mouvement pour sortir du lit."
  },
  "walk": {
   "parts": [],
   "none": "Seulement de la course ou de la marche sur tapis."
  },
  "catcow": {
   "parts": [
    {
     "clip": "cat-camel"
    }
   ]
  },
  "bridge-am": {
   "parts": [
    {
     "clip": "glute-bridge"
    }
   ]
  },
  "birddog": {
   "parts": [
    {
     "clip": "bird-dog"
    }
   ]
  },
  "knight": {
   "parts": [
    {
     "clip": "half-kneeling-hip-flexor-rock"
    }
   ],
   "note": "La démo bouge doucement. Pour t’étirer, garde la position 20 secondes par côté."
  },
  "pushup": {
   "parts": [
    {
     "clip": "push-up"
    }
   ]
  },
  "chinup": {
   "parts": [
    {
     "clip": "chin-ups"
    }
   ]
  },
  "rower": {
   "parts": [
    {
     "clip": "steady-state-rowing-machine"
    }
   ]
  }
 },
 "clips": {
  "dumbbell-goblet-squat": {
   "source": "Dumbbell Goblet Squat",
   "muscles": [
    [
     "Devant des cuisses",
     1
    ],
    [
     "Fesses",
     0.85
    ],
    [
     "Intérieur des cuisses",
     0.5
    ],
    [
     "Ventre",
     0.35
    ]
   ]
  },
  "dumbbell-row-unilateral": {
   "source": "Dumbbell Row Unilateral",
   "muscles": [
    [
     "Haut du dos",
     1
    ],
    [
     "Côtés du dos",
     0.9
    ],
    [
     "Arrière des épaules",
     0.6
    ],
    [
     "Avant des bras",
     0.6
    ],
    [
     "Haut des épaules",
     0.5
    ],
    [
     "Bas du dos",
     0.4
    ]
   ]
  },
  "dumbbell-stiff-leg-deadlift": {
   "source": "Dumbbell Stiff Leg Deadlift",
   "muscles": [
    [
     "Arrière des cuisses",
     1
    ],
    [
     "Fesses",
     0.9
    ],
    [
     "Bas du dos",
     0.65
    ],
    [
     "Intérieur des cuisses",
     0.4
    ],
    [
     "Avant-bras",
     0.35
    ],
    [
     "Haut du dos",
     0.3
    ]
   ]
  },
  "dumbbell-seated-overhead-press": {
   "source": "Dumbbell Seated Overhead Press",
   "muscles": [
    [
     "Avant des épaules",
     1
    ],
    [
     "Côtés des épaules",
     0.7
    ],
    [
     "Arrière des bras",
     0.7
    ],
    [
     "Haut des épaules",
     0.3
    ]
   ]
  },
  "dumbbell-reverse-lunge": {
   "source": "Dumbbell Reverse Lunge",
   "muscles": [
    [
     "Devant des cuisses",
     1
    ],
    [
     "Fesses",
     0.9
    ],
    [
     "Arrière des cuisses",
     0.45
    ],
    [
     "Intérieur des cuisses",
     0.4
    ],
    [
     "Mollets",
     0.3
    ],
    [
     "Avant-bras",
     0.3
    ]
   ]
  },
  "floor-press": {
   "source": "Floor Press",
   "muscles": [
    [
     "Arrière des bras",
     1
    ],
    [
     "Poitrine",
     0.9
    ],
    [
     "Avant des épaules",
     0.5
    ]
   ]
  },
  "glute-bridge": {
   "source": "Glute Bridge",
   "muscles": [
    [
     "Fesses",
     1
    ],
    [
     "Arrière des cuisses",
     0.7
    ],
    [
     "Devant des cuisses",
     0.3
    ],
    [
     "Ventre",
     0.3
    ]
   ]
  },
  "front-plank-on-elbows": {
   "source": "Front Plank on Elbows",
   "muscles": [
    [
     "Ventre",
     1
    ],
    [
     "Avant des épaules",
     0.4
    ],
    [
     "Fesses",
     0.3
    ],
    [
     "Devant des cuisses",
     0.3
    ]
   ]
  },
  "bird-dog": {
   "source": "Bird Dog",
   "muscles": [
    [
     "Ventre",
     1
    ],
    [
     "Fesses",
     0.8
    ],
    [
     "Bas du dos",
     0.7
    ],
    [
     "Avant des épaules",
     0.4
    ]
   ]
  },
  "arm-circles-front-back": {
   "source": "Arm Circles Front / Back",
   "muscles": [
    [
     "Côtés des épaules",
     1
    ],
    [
     "Avant des épaules",
     0.7
    ],
    [
     "Arrière des épaules",
     0.7
    ],
    [
     "Haut des épaules",
     0.3
    ]
   ]
  },
  "cat-camel": {
   "source": "Cat Camel",
   "muscles": [
    [
     "Ventre",
     1
    ],
    [
     "Bas du dos",
     0.8
    ],
    [
     "Haut du dos",
     0.6
    ]
   ]
  },
  "bodyweight-squat": {
   "source": "Bodyweight Squat",
   "muscles": [
    [
     "Devant des cuisses",
     1
    ],
    [
     "Fesses",
     0.85
    ],
    [
     "Intérieur des cuisses",
     0.5
    ],
    [
     "Arrière des cuisses",
     0.35
    ]
   ]
  },
  "bodyweight-deadlift": {
   "source": "Bodyweight Deadlift",
   "muscles": [
    [
     "Arrière des cuisses",
     1
    ],
    [
     "Fesses",
     0.9
    ],
    [
     "Bas du dos",
     0.65
    ],
    [
     "Intérieur des cuisses",
     0.4
    ],
    [
     "Avant-bras",
     0.35
    ],
    [
     "Haut du dos",
     0.3
    ]
   ]
  },
  "half-kneeling-hip-flexor-rock": {
   "source": "Half Kneeling Hip Flexor Rock",
   "muscles": [
    [
     "Devant des hanches",
     1
    ],
    [
     "Devant des cuisses",
     0.7
    ],
    [
     "Fesses",
     0.4
    ]
   ]
  },
  "dumbbell-curl": {
   "source": "Dumbbell Curl",
   "muscles": [
    [
     "Avant des bras",
     1
    ],
    [
     "Avant-bras",
     0.5
    ]
   ]
  },
  "dumbbell-seated-overhead-tricep-extension": {
   "source": "Dumbbell Seated Overhead Tricep Extension",
   "muscles": [
    [
     "Arrière des bras",
     1
    ]
   ]
  },
  "dumbbell-lateral-raise": {
   "source": "Dumbbell Lateral Raise",
   "muscles": [
    [
     "Côtés des épaules",
     1
    ],
    [
     "Avant des épaules",
     0.4
    ],
    [
     "Haut des épaules",
     0.4
    ]
   ]
  },
  "push-up": {
   "source": "Push Up",
   "muscles": [
    [
     "Poitrine",
     1
    ],
    [
     "Arrière des bras",
     0.8
    ],
    [
     "Avant des épaules",
     0.7
    ],
    [
     "Ventre",
     0.4
    ]
   ]
  },
  "chin-ups": {
   "source": "Chin Ups",
   "muscles": [
    [
     "Côtés du dos",
     1
    ],
    [
     "Avant des bras",
     0.9
    ],
    [
     "Haut du dos",
     0.7
    ],
    [
     "Avant-bras",
     0.5
    ],
    [
     "Poitrine",
     0.2
    ]
   ]
  },
  "steady-state-rowing-machine": {
   "source": "Steady-State Rowing Machine",
   "muscles": [
    [
     "Devant des cuisses",
     1
    ],
    [
     "Haut du dos",
     0.9
    ],
    [
     "Côtés du dos",
     0.8
    ],
    [
     "Arrière des cuisses",
     0.7
    ],
    [
     "Fesses",
     0.7
    ],
    [
     "Avant des bras",
     0.5
    ],
    [
     "Bas du dos",
     0.5
    ],
    [
     "Ventre",
     0.4
    ]
   ]
  }
 }
};

/** Clé de la démo d’un mouvement (la planche douce a la sienne). */
export const demoKey = (m) => (m?.id === 'plank' && m.soft ? 'plank-soft' : m?.id);
