// Les plans : quoi faire, dans quel ordre.
export const PAIR_SIZE = 2;
export const FEELS = {
  ok: { id: 'ok', label: 'Ça va', line: 'Aujourd’hui : la séance complète, les 8 mouvements.', morning: 'Routine complète, à ton rythme.', exercises: ['goblet', 'row', 'rdl', 'press', 'lunge', 'floor', 'bridge', 'plank'], warmupClip: 'warmup-normal' },
  stiff: { id: 'stiff', label: 'Raide', line: 'Dos raide : on retire « Pencher les hanches » et la planche se fait à quatre pattes, pour ménager le bas du dos.', morning: 'Dos raide : fais des gestes plus petits et plus lents pour le laisser se réchauffer.', exercises: ['goblet', 'row', 'lunge', 'press', 'bridge', 'floor', 'plank'], softPlank: true, warmupClip: 'warmup-raide' },
  hurt: { id: 'hurt', label: 'Mal', line: 'Dos qui fait mal : séance courte, sans se pencher et avec un squat plus léger, pour le laisser se calmer.', morning: 'Dos qui fait mal : reste dans ce qui ne pique pas et arrête un geste qui augmente la douleur.', exercises: ['goblet', 'row', 'bridge', 'press', 'plank'], softPlank: true, lightSquat: true, warmupClip: 'warmup-mal' },
};
export const PLAN_TEXT = {
  quoi: 'Chaque matin : 6 minutes pour le bas du dos, puis la douche sans te plier. Et 3 séances d’haltères par semaine.',
  quand: 'Au réveil. Haltères lundi, mercredi et vendredi, jamais deux jours de suite.',
  pourquoi: 'Le bas du dos raidit la nuit. On le réveille en douceur et on renforce autour de lui.',
  lendemain: ['La routine du matin, tous les jours : c’est ce qui aide le plus le dos.', 'Étirements doux des muscles travaillés.', 'Aucun étirement forcé du bas du dos.'],
};
