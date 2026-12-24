// Les deux gabarits de Pilier.
export const PROFILES = {
  homme: {
    id: 'homme', label: 'Homme', taille: '5\'10"', poids: '160 lb', frame: 'mince et grand',
    proteines: '120 à 145 g par jour',
    charges: { goblet: 15, row: 25, rdl: 15, press: 15, lunge: 15, floor: 15, bridge: 15, plank: 0 },
    depart: 'Départ : haltères de 15 lb, et 25 lb pour tirer.',
    leviers: 'Bras et jambes longs : le même haltère pèse plus au bout du geste. Prends ton temps pour le haut du corps.',
    rameur: 'Avec de grandes jambes et de grands bras, le niveau 13 est trop lourd. Vise 6 à 8 : la force vient des haltères.',
    pompes: 'À 160 lb, à chaque pompe, c’est ton propre poids que tu soulèves.',
    progres: [
      'Monte d’un haltère à la fois : 10, 15, 20, puis 25 lb.',
      'On monte quand toutes les séries sont propres et que tu aurais pu en faire 2 de plus.',
      'Les jambes montent plus vite. Épaules, poitrine et tirage : sois patient.',
      'Si le dos tire ou si le mouvement devient croche, redescends le poids.',
    ],
  },
  fille: {
    id: 'fille', label: 'Fille', taille: '5\'3"', poids: '100 lb', frame: 'plus petite et plus légère',
    proteines: '70 à 90 g par jour',
    charges: { goblet: 10, row: 10, rdl: 10, press: 10, lunge: 10, floor: 10, bridge: 10, plank: 0 },
    depart: 'Départ : haltères de 10 lb partout.',
    leviers: 'Bras et jambes plus courts. On commence à 10 lb partout et on y reste tant que ce n’est pas facile.',
    rameur: 'À 100 lb, le niveau 13 est trop lourd pour le dos. Rame 10 à 15 min d’un trait, niveau 4 à 6.',
    pompes: 'À 100 lb, à chaque pompe, c’est ton propre poids. La forme compte plus que le nombre.',
    progres: [
      'Commence à 10 lb partout, même pour tirer.',
      'Monte d’un haltère seulement quand 3 séries de 12 sont propres, avec 2 répétitions de reste.',
      'Épaules, poitrine et tirage restent à 10 lb plus longtemps que les jambes.',
      'Si le dos tire : enlève « Pencher les hanches » et garde le pont, le squat, le tirage et la planche.',
      'Pompes : 3 séries propres. Pas 120 d’un coup.',
    ],
  },
};
export const WEIGHTS = [10, 15, 20, 25];
